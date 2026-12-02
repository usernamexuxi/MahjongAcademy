import { useCallback, useMemo, useState } from 'react'
import { chooseAgariyame, nextRound, startMatch, type MatchState } from '../../../engine/game/match'
import { applyAction } from '../../../engine/game/round'
import type { RoundAction, RoundState, Seat } from '../../../engine/game/types'
import { toPlayerView, type PlayerView } from '../../../engine/game/view'
import { toRuleSet, type MatchOptions } from '../../home'
import { useAiTurns, type AiStatus } from './useAiTurns'

export const HUMAN_SEAT: Seat = 0

export interface MatchControls {
  match: MatchState
  view: PlayerView
  act(action: RoundAction): void
  proceed(): void
  /** 오라스 화료중지 선택(사람이 친일 때). end 면 대국을 끝낸다. */
  chooseStop(end: boolean): void
  aiStatus: AiStatus
  retryAi(): void
}

/** AI 친이 화료중지를 고를 수 있으면 언제나 끝낸다. 1위를 지키는 편이 이득이라 실전에서도 대개 그렇게 한다. */
function afterRound(match: MatchState): MatchState {
  const next = nextRound(match)
  return next.awaitingAgariyame && next.dealer !== HUMAN_SEAT ? chooseAgariyame(next, true) : next
}

export function useMatch(options: MatchOptions): MatchControls {
  const [match, setMatch] = useState<MatchState>(() => startMatch(toRuleSet(options), options.seed))

  // 행동은 그것을 고른 국면에만 적용한다. 그 사이 국면이 바뀌었으면(두 번 누름·늦게 온 AI 답) 버린다.
  const applyFrom = useCallback((from: RoundState, action: RoundAction) => {
    setMatch((current) => (current.round === from ? { ...current, round: applyAction(from, action) } : current))
  }, [])
  const { aiStatus, retryAi } = useAiTurns(match.round, HUMAN_SEAT, applyFrom)

  const view = useMemo(() => toPlayerView(match.round, HUMAN_SEAT), [match.round])
  const act = useCallback((action: RoundAction) => applyFrom(match.round, action), [applyFrom, match.round])
  const proceed = useCallback(() => {
    setMatch((current) => (current === match ? afterRound(current) : current))
  }, [match])
  const chooseStop = useCallback(
    (end: boolean) => setMatch((current) => (current === match ? chooseAgariyame(current, end) : current)),
    [match],
  )

  return { match, view, act, proceed, chooseStop, aiStatus, retryAi }
}
