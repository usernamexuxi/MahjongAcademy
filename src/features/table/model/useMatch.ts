import { useCallback, useEffect, useMemo, useState } from 'react'
import { startMatch, type MatchState } from '../../../engine/game/match'
import { applyAction } from '../../../engine/game/round'
import type { RoundAction, RoundState } from '../../../engine/game/types'
import { toPlayerView, type PlayerView } from '../../../engine/game/view'
import { toRuleSet, type MatchOptions } from '../../home'
import { useMatchRecorder, type MatchRecord } from '../../review'
import { aiPlayers } from './aiPlayers'
import { advanceMatch, HUMAN_SEAT, stopOrContinue } from './roundEnd'
import { useAiTurns, type AiStatus } from './useAiTurns'
import { useAutoDiscard } from './useAutoDiscard'

export interface MatchControls {
  match: MatchState
  view: PlayerView
  act(action: RoundAction): void
  /** 시간 제한이 다 되어 대신 하는 행동. 복기에 「시간 초과로 자동 처리」로 남는다. */
  actOnTimeout(action: RoundAction): void
  proceed(): void
  /** 오라스 화료중지 선택(사람이 친일 때). end 면 대국을 끝낸다. 국을 아직 넘기지 않았으면 넘긴 뒤 고른다. */
  chooseStop(end: boolean): void
  aiStatus: AiStatus
  retryAi(): void
  /** 지금까지의 복기 기록. 열 때만 읽는다. */
  record(): MatchRecord
}

export function useMatch(options: MatchOptions): MatchControls {
  const [match, setMatch] = useState<MatchState>(() => startMatch(toRuleSet(options), options.seed))

  // 행동은 그것을 고른 국면에만 적용한다. 그 사이 국면이 바뀌었으면(두 번 누름·늦게 온 AI 답) 버린다.
  const applyFrom = useCallback((from: RoundState, action: RoundAction) => {
    setMatch((current) => (current.round === from ? { ...current, round: applyAction(from, action) } : current))
  }, [])
  const players = useMemo(() => aiPlayers({ aiLevel: options.aiLevel, seed: options.seed }), [options.aiLevel, options.seed])
  const { aiStatus, retryAi } = useAiTurns(match.round, HUMAN_SEAT, applyFrom, players)

  const view = useMemo(() => toPlayerView(match.round, HUMAN_SEAT), [match.round])
  const recorder = useMatchRecorder()
  const decide = useCallback(
    (action: RoundAction, timedOut: boolean) => {
      recorder.decide(match, { view, action, timedOut })
      applyFrom(match.round, action)
    },
    [applyFrom, match, view, recorder],
  )
  const act = useCallback((action: RoundAction) => decide(action, false), [decide])
  const actOnTimeout = useCallback((action: RoundAction) => decide(action, true), [decide])
  useEffect(() => {
    if (match.round.phase === 'ended') recorder.endRound(match)
  }, [match, recorder])
  useAutoDiscard(view, act)
  const proceed = useCallback(() => {
    setMatch((current) => (current === match ? advanceMatch(current) : current))
  }, [match])
  const chooseStop = useCallback(
    (end: boolean) => setMatch((current) => (current === match ? stopOrContinue(current, end) : current)),
    [match],
  )

  return { match, view, act, actOnTimeout, proceed, chooseStop, aiStatus, retryAi, record: recorder.current }
}
