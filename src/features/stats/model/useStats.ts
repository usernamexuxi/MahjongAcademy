import { useCallback, useState } from 'react'
import { addMatch, EMPTY_STATS } from './statsReducer'
import { browserStore, clearStats, loadStats, saveStats } from './statsStorage'
import type { MatchOutcome, StatsData } from './statsTypes'

/** 끝낸 대국을 저장소의 기록에 더한다. 저장하지 못해도 대국 흐름은 막지 않는다. */
export function recordMatchStats(outcome: MatchOutcome): boolean {
  const store = browserStore()
  return saveStats(addMatch(loadStats(store), outcome), store)
}

export interface StatsControls {
  data: StatsData
  /** 저장소를 쓸 수 없는 브라우저면 false. */
  available: boolean
  reset(): void
}

export function useStats(): StatsControls {
  const [store] = useState(browserStore)
  const [data, setData] = useState<StatsData>(() => loadStats(store))
  const reset = useCallback(() => {
    clearStats(store)
    setData(EMPTY_STATS)
  }, [store])
  return { data, available: store !== null, reset }
}
