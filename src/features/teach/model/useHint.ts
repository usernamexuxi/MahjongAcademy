import { useCallback, useMemo, useState } from 'react'
import type { PlayerView } from '../../../engine/game/view'
import { coachAdvice, type CoachAdvice } from './coach'
import type { TeachNote } from './types'

export interface HintState {
  /** 지금 힌트를 청할 수 있는가(코치가 권할 버림패가 있는 내 차례). */
  available: boolean
  shown: boolean
  notes: TeachNote[]
  recommendedId: number | null
  request(): void
}

type HintView = Omit<HintState, 'request'>

/** 힌트는 누른 그 뷰에만 붙는다. 행동하면 뷰가 새로 만들어지므로 다음 차례엔 다시 눌러야 한다. */
export function hintFor(advice: CoachAdvice | null, requestedFor: PlayerView | null, view: PlayerView): HintView {
  if (advice === null) return { available: false, shown: false, notes: [], recommendedId: null }
  if (requestedFor !== view) return { available: true, shown: false, notes: [], recommendedId: null }
  return { available: true, shown: true, notes: [{ type: 'coach', advice }], recommendedId: advice.tileId }
}

/** 중급 단계 대국의 힌트: 청할 때만 2단계 코치의 추천을 그 차례에 한해 보여 준다. 꺼져 있으면 계산하지 않는다. */
export function useHint(view: PlayerView, enabled: boolean): HintState {
  const [requestedFor, setRequestedFor] = useState<PlayerView | null>(null)
  // 유효패 계산은 뷰가 바뀔 때 한 번만 한다. 대기 중 다시 그려질 때마다 구하면 화면이 끊긴다.
  const advice = useMemo(() => (enabled ? coachAdvice(view) : null), [view, enabled])
  const request = useCallback(() => setRequestedFor(view), [view])
  return { ...hintFor(advice, requestedFor, view), request }
}
