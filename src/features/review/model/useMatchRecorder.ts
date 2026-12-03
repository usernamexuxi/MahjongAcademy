import { useMemo, useRef } from 'react'
import type { MatchState } from '../../../engine/game/match'
import { EMPTY_RECORD, recordDecision, recordRoundEnd, roundIndexOf } from './recorder'
import type { Decision, MatchRecord } from './reviewTypes'

export interface MatchRecorder {
  /** match 는 선택한 순간의 대국(국 번호를 정하는 데만 쓴다). */
  decide(match: MatchState, decision: Decision): void
  endRound(match: MatchState): void
  current(): MatchRecord
}

/**
 * 대국 중 내 선택과 끝난 국을 모은다. ref 에 담아 기록이 늘어도 화면을 다시 그리지 않는다 — 기록은
 * 복기를 열 때만 읽는다. 뷰는 화면이 이미 만든 것을 그대로 붙잡아 따로 복사하지 않는다.
 */
export function useMatchRecorder(): MatchRecorder {
  const record = useRef<MatchRecord>(EMPTY_RECORD)
  return useMemo(
    () => ({
      decide: (match, decision) => {
        record.current = recordDecision(record.current, roundIndexOf(match), decision)
      },
      endRound: (match) => {
        record.current = recordRoundEnd(record.current, roundIndexOf(match), match)
      },
      current: () => record.current,
    }),
    [],
  )
}
