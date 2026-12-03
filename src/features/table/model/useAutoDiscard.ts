import { useEffect } from 'react'
import type { RoundAction } from '../../../engine/game/types'
import type { PlayerView } from '../../../engine/game/view'
import { autoDiscardFor } from './autoDiscard'

/** 쯔모패가 손에 들어온 것을 눈으로 확인할 만큼만 기다린다. */
const AUTO_DISCARD_DELAY_MS = 500

/**
 * 리치 후 고를 것이 없는 쯔모기리를 대신 한다. 기다리는 사이 국면이 바뀌면 뷰가 바뀌어 타이머가 풀리고,
 * act 도 고른 국면에만 적용하므로 늦게 도는 타이머가 다른 국면을 건드리지 않는다.
 */
export function useAutoDiscard(view: PlayerView, act: (action: RoundAction) => void): void {
  useEffect(() => {
    const action = autoDiscardFor(view)
    if (action === null) return
    const timer = setTimeout(() => act(action), AUTO_DISCARD_DELAY_MS)
    return () => clearTimeout(timer)
  }, [view, act])
}
