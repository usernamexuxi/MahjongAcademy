import { useMemo, useState } from 'react'
import type { PlayerView } from '../../../engine/game/view'
import type { RuleSet } from '../../../engine/rules/ruleset'
import { buttonNotes } from './buttonNotes'
import { coachAdvice } from './coach'
import { stickyNotes } from './stickyNotes'
import type { TeachNote } from './types'

/** 막힌 이유를 가장 위에, 버튼 설명을 그다음, 텐파이·도라 같은 배경 설명을 아래에 둔다. */
const PRIORITY: Record<TeachNote['type'], number> = {
  noYaku: 0,
  furiten: 1,
  called: 2,
  coachDiffers: 3,
  chiOnlyFromKami: 4,
  option: 5,
  callBreaksMenzen: 6,
  callLosesYaku: 7,
  coach: 8,
  riichi: 9,
  tenpai: 10,
  dora: 11,
}

export function orderNotes(notes: readonly TeachNote[]): TeachNote[] {
  return [...notes].sort((a, b) => PRIORITY[a.type] - PRIORITY[b.type])
}

interface Tracked {
  view: PlayerView
  sticky: TeachNote[]
}

/**
 * 초보 단계 대국의 설명 목록. 일어난 일에 붙는 설명은 앞 뷰와 비교해 갈아 끼우고(stickyNotes),
 * 버튼 설명은 지금 뷰에서 바로 만든다. 꺼져 있으면 아무것도 계산하지 않는다.
 */
export interface TeachState {
  notes: TeachNote[]
  /** 코치가 권하는 버릴 패. 내 타패 차례가 아니거나 설명이 꺼져 있으면 null. */
  recommendedId: number | null
}

const OFF: TeachState = { notes: [], recommendedId: null }

export function useTeachNotes(view: PlayerView, rules: RuleSet, enabled: boolean): TeachState {
  const [tracked, setTracked] = useState<Tracked>(() => ({
    view,
    sticky: enabled ? (stickyNotes({ prev: null, view, rules, current: [] }) ?? []) : [],
  }))
  // 뷰가 바뀐 렌더에서 바로 이전 뷰와 비교한다(렌더 중 상태 조정). effect 로 하면 한 박자 늦게 그려진다.
  if (enabled && tracked.view !== view) {
    const next = stickyNotes({ prev: tracked.view, view, rules, current: tracked.sticky })
    setTracked({ view, sticky: next ?? tracked.sticky })
  }
  // 꺼지면(국이 끝나면) 쌓인 설명을 비운다. 다시 켜졌을 때 지난 국의 설명이 되살아나지 않게.
  if (!enabled && tracked.sticky.length > 0) setTracked({ view, sticky: [] })
  // 코치(유효패 계산)와 버튼 설명은 뷰가 바뀔 때 한 번만 구한다. 대기 중 다시 그려질 때마다 구하면 화면이 끊긴다.
  const live = useMemo(() => {
    if (!enabled) return null
    const advice = coachAdvice(view)
    const coach: TeachNote[] = advice === null ? [] : [{ type: 'coach', advice }]
    return { notes: [...buttonNotes(view, rules), ...coach], recommendedId: advice?.tileId ?? null }
  }, [view, rules, enabled])
  if (live === null) return OFF
  return { notes: orderNotes([...tracked.sticky, ...live.notes]), recommendedId: live.recommendedId }
}
