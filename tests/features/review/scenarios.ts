import { startMatch, type MatchState } from '../../../src/engine/game/match'
import type { RoundAction, RoundState } from '../../../src/engine/game/types'
import { toPlayerView, type PlayerView } from '../../../src/engine/game/view'
import type { Decision } from '../../../src/features/review/model/reviewTypes'
import { act, discardKind, ITTSU_WAIT_14P, NO_RED_RULES, NOTEN_A, NOTEN_B, NOTEN_C, NOTEN_D, passAll, startRound, tsumogiri } from '../../engine/game/roundHelpers'

export function matchWith(round: RoundState): MatchState {
  return { ...startMatch({ ...NO_RED_RULES, length: 'east' }, 1), dealer: round.dealer, round }
}

function decide(state: RoundState, notation: string, riichi = false): { decision: Decision; next: RoundState } {
  const view: PlayerView = toPlayerView(state, 0)
  const next = discardKind(state, notation, riichi)
  const action = next.log[next.log.length - 1]
  if (action === undefined) throw new Error('행동 기록이 없습니다')
  return { decision: { view, action, timedOut: false }, next }
}

/**
 * 나(0, 친)는 첫 차례에 9삭을 버리고, 하가(1)가 2자(남)를 버리며 리치한다. 다음 차례에 나는
 * 현물 남을 들고도 1통을 버려 하가에게 론당한다.
 */
export function dealInToRiichi(): { decisions: Decision[]; end: RoundState } {
  const hands = { 0: NOTEN_A, 1: ITTSU_WAIT_14P, 2: NOTEN_C, 3: NOTEN_D }
  let state = startRound({ hands, draws: '9s2z8s8m7z', rules: NO_RED_RULES })
  const first = decide(state, '9s')
  state = passAll(first.next)
  state = passAll(discardKind(state, '2z', true))
  state = passAll(tsumogiri(state))
  state = passAll(tsumogiri(state))
  const second = decide(state, '1p')
  const end = act(second.next, { seat: 1, type: 'ron' })
  if (end.phase !== 'ended') throw new Error('론으로 끝나지 않았습니다')
  return { decisions: [first.decision, second.decision], end }
}

/** 친(0)이 첫 쯔모 1통으로 화료한다(천화). 화료할 수 있던 차례를 넘기지 않은 기록. */
export function tsumoAtStart(): { decisions: Decision[]; end: RoundState } {
  const start = startRound({ hands: { 0: ITTSU_WAIT_14P, 1: NOTEN_B, 2: NOTEN_C, 3: NOTEN_D }, draws: '1p', rules: NO_RED_RULES })
  const action: RoundAction = { seat: 0, type: 'tsumo' }
  return { decisions: [{ view: toPlayerView(start, 0), action, timedOut: false }], end: act(start, action) }
}
