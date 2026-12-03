import { abortiveAfterPass, settleAbortive } from './abortive'
import { applyCall, callOptionsAfterDiscard, chankanOptions, resolveCalls } from './calls'
import { drawFor, endRound, establishRiichi, isFirstTurn, markPassedTile, nextSeat, withPlayer } from './flow'
import { furitenAfterOwnDiscard } from './furiten'
import { completeKan, declareAnkan, declareKakan } from './kan'
import { legalActions, ronWin, tsumoWin } from './legal'
import { setupRound } from './roundSetup'
import { settleExhaustive, settleWins } from './settle'
import type { TileKind } from '../tiles/tile'
import type { LastDiscard, PendingCalls, RoundAction, RoundConfig, RoundState, Seat, WinRecord } from './types'

export { legalActions } from './legal'

const TRIPLE_RON = 3
const SEATS_IN_ORDER: readonly Seat[] = [0, 1, 2, 3]

/** 합법 행동 목록에 없는 행동. 엔진 계약 위반이므로 조용히 무시하지 않고 던진다. */
export class IllegalActionError extends Error {
  readonly action: RoundAction

  constructor(action: RoundAction, reason: string) {
    super(`허용되지 않는 행동입니다(${reason}): ${JSON.stringify(action)}`)
    this.name = 'IllegalActionError'
    this.action = action
  }
}

/** 배패를 마치고 친이 첫 패를 쯔모한 상태. */
export function createRound(config: RoundConfig): RoundState {
  return setupRound(config)
}

/** 키 순서가 달라도 같은 행동이면 같은 문자열이 되도록 키를 정렬한다. */
function actionKey(action: RoundAction): string {
  return JSON.stringify(Object.entries(action).sort(([a], [b]) => (a < b ? -1 : 1)))
}

/** 선언할 수 있는 자리가 있으면 응답을 기다리고, 없으면 바로 다음으로 넘어간다. */
function openCallWindow(
  state: RoundState,
  options: PendingCalls['options'],
  onEmpty: (state: RoundState) => RoundState,
): RoundState {
  if (Object.keys(options).length === 0) return onEmpty(state)
  return { ...state, phase: 'awaitCall', pendingCalls: { options, responses: {} } }
}

/**
 * 아무도 론·울음을 하지 않은 타패: 리치 성립 → 후리텐 표시 → 도중유국(사가리치·사풍연타·사깡유국)
 * → 패산이 비었으면 황패유국 → 아니면 다음 자리 쯔모.
 */
function resolvePassedDiscard(state: RoundState, last: LastDiscard): RoundState {
  const passed = markPassedTile(establishRiichi(state, last), last.seat, last.tile.kind)
  const next: RoundState = { ...passed, pendingCalls: null }
  const reason = abortiveAfterPass(next)
  if (reason !== null) return endRound(next, settleAbortive(next, reason))
  if (next.wall.live.length === 0) return endRound(next, settleExhaustive(next))
  return drawFor(next, nextSeat(last.seat))
}

function discardCount(state: RoundState): number {
  return SEATS_IN_ORDER.reduce<number>((sum, seat) => sum + state.players[seat].pond.length, 0)
}

function applyDiscard(state: RoundState, seat: Seat, tileId: number, riichi: boolean): RoundState {
  const player = state.players[seat]
  const tile = player.hand.find((candidate) => candidate.id === tileId)
  if (tile === undefined) throw new IllegalActionError({ seat, type: 'discard', tileId, riichi }, '손에 없는 패')
  const declared = riichi ? (isFirstTurn(state, seat) ? 'double' : 'riichi') : 'none'
  const discarded = furitenAfterOwnDiscard({
    ...player,
    hand: player.hand.filter((candidate) => candidate.id !== tileId),
    pond: [...player.pond, { tile, called: false, riichi, order: discardCount(state) }],
    // 이펫츠는 리치 후 자기 다음 타패까지다.
    ippatsu: false,
  })
  const last: LastDiscard = { seat, tile, riichi: declared }
  const next: RoundState = {
    ...withPlayer(state, seat, discarded),
    drawn: null,
    lastDiscard: last,
    kuikae: [],
    rinshan: false,
  }
  return openCallWindow(next, callOptionsAfterDiscard(next), (s) => resolvePassedDiscard(s, last))
}

/** 안깡·가깡 선언. 창깡할 수 있는 사람이 있으면 응답을 기다리고, 없으면 깡이 확정된다. */
function applyKan(state: RoundState, seat: Seat, kind: TileKind, type: 'ankan' | 'kakan'): RoundState {
  const declared = type === 'ankan' ? declareAnkan(state, seat, kind) : declareKakan(state, seat, kind)
  return openCallWindow(declared, chankanOptions(declared), (s) => completeKan(s, seat))
}

function finishWins(state: RoundState, wins: (WinRecord | null)[]): RoundState {
  const valid = wins.filter((win): win is WinRecord => win !== null)
  if (valid.length !== wins.length) throw new Error('합법으로 판정된 화료의 점수를 다시 구하지 못했습니다')
  return endRound(state, settleWins(state, valid))
}

function finishRons(state: RoundState, rons: RoundAction[]): RoundState {
  if (rons.length >= TRIPLE_RON && state.rules.tripleRonAbort) {
    return endRound(state, settleAbortive(state, 'tripleRon'))
  }
  return finishWins(
    state,
    rons.map((ron) => ronWin(state, ron.seat)),
  )
}

/** 아무도 선언하지 않았다. 창깡을 기다리던 깡이면 깡을 확정하고, 타패면 다음으로 넘긴다. */
function resolveUnclaimed(state: RoundState, last: LastDiscard | null): RoundState {
  const claim = state.kanClaim
  if (claim !== null) return completeKan(markPassedTile(state, claim.seat, claim.tile.kind), claim.seat)
  if (last === null) throw new Error('응답할 타패가 없습니다')
  return resolvePassedDiscard(state, last)
}

function applyResponse(state: RoundState, action: RoundAction): RoundState {
  const pending = state.pendingCalls
  const claimSeat = state.kanClaim?.seat ?? state.lastDiscard?.seat
  if (pending === null || claimSeat === undefined) throw new IllegalActionError(action, '응답할 타패가 없음')
  const responses = { ...pending.responses, [action.seat]: action }
  const next: RoundState = { ...state, pendingCalls: { ...pending, responses } }
  const waiting = Object.keys(pending.options).some((seat) => responses[Number(seat) as Seat] === undefined)
  if (waiting) return next
  const chosen = resolveCalls(responses, claimSeat)
  const first = chosen[0]
  if (first === undefined) return resolveUnclaimed(next, state.lastDiscard)
  if (first.type === 'ron') return finishRons(next, chosen)
  if (first.type === 'chi' || first.type === 'pon' || first.type === 'daiminkan') return applyCall(next, first)
  throw new IllegalActionError(first, '응답으로 처리할 수 없는 선언')
}

/**
 * 행동 하나를 적용한 새 상태. 원래 상태는 바꾸지 않는다.
 * legalActions(state, action.seat) 에 없는 행동이면 IllegalActionError 를 던진다.
 */
export function applyAction(state: RoundState, action: RoundAction): RoundState {
  const key = actionKey(action)
  if (!legalActions(state, action.seat).some((legal) => actionKey(legal) === key)) {
    throw new IllegalActionError(action, `${state.phase} 단계의 합법 행동이 아님`)
  }
  const logged: RoundState = { ...state, log: [...state.log, action] }
  switch (action.type) {
    case 'discard':
      return applyDiscard(logged, action.seat, action.tileId, action.riichi)
    case 'tsumo':
      return finishWins(logged, [tsumoWin(logged, action.seat)])
    case 'ankan':
    case 'kakan':
      return applyKan(logged, action.seat, action.kind, action.type)
    case 'kyuushu':
      return endRound(logged, settleAbortive(logged, 'kyuushu'))
    case 'ron':
    case 'pass':
    case 'chi':
    case 'pon':
    case 'daiminkan':
      return applyResponse(logged, action)
  }
}
