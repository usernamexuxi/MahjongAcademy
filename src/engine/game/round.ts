import { drawFromLive } from './draw'
import { furitenAfterOwnDiscard, furitenAfterPassedTile } from './furiten'
import { callOptionsAfterDiscard, isFirstTurn, legalActions, ronWin, tsumoWin } from './legal'
import { SEATS, setupRound } from './roundSetup'
import { settleExhaustive, settleWin, type Settlement } from './settle'
import type { LastDiscard, PlayerState, RoundAction, RoundConfig, RoundState, Seat, WinRecord } from './types'

export { legalActions } from './legal'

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

function nextSeat(seat: Seat): Seat {
  return ((seat + 1) % SEATS.length) as Seat
}

function withPlayer(state: RoundState, seat: Seat, player: PlayerState): RoundState {
  return { ...state, players: { ...state.players, [seat]: player } }
}

function endRound(state: RoundState, settlement: Settlement): RoundState {
  return {
    ...state,
    phase: 'ended',
    pendingCalls: null,
    drawn: null,
    result: settlement.result,
    scores: settlement.scores,
    riichiSticks: settlement.riichiSticks,
  }
}

function drawFor(state: RoundState, seat: Seat): RoundState {
  const { tile, wall } = drawFromLive(state.wall)
  const player = state.players[seat]
  const next = withPlayer(state, seat, { ...player, hand: [...player.hand, tile] })
  return { ...next, wall, drawn: tile, turn: seat, phase: 'awaitDiscard' }
}

/** 리치 선언패가 론당하지 않고 지나간 순간 리치가 성립하고 리치봉을 낸다. */
function establishRiichi(state: RoundState, last: LastDiscard): RoundState {
  if (last.riichi === 'none') return state
  const player = state.players[last.seat]
  const next = withPlayer(state, last.seat, { ...player, riichi: last.riichi, ippatsu: true })
  const stick = state.rules.riichiStick
  return {
    ...next,
    scores: { ...next.scores, [last.seat]: next.scores[last.seat] - stick },
    riichiSticks: next.riichiSticks + 1,
  }
}

function markPassedTile(state: RoundState, last: LastDiscard): RoundState {
  let next = state
  for (const seat of SEATS) {
    if (seat === last.seat) continue
    next = withPlayer(next, seat, furitenAfterPassedTile(next.players[seat], last.tile.kind))
  }
  return next
}

/** 아무도 론하지 않은 타패: 리치 성립 → 후리텐 표시 → 패산이 비었으면 황패유국, 아니면 다음 자리 쯔모. */
function resolvePassedDiscard(state: RoundState, last: LastDiscard): RoundState {
  const next = { ...markPassedTile(establishRiichi(state, last), last), pendingCalls: null }
  if (next.wall.live.length === 0) return endRound(next, settleExhaustive(next))
  return drawFor(next, nextSeat(last.seat))
}

function applyDiscard(state: RoundState, seat: Seat, tileId: number, riichi: boolean): RoundState {
  const player = state.players[seat]
  const tile = player.hand.find((candidate) => candidate.id === tileId)
  if (tile === undefined) throw new IllegalActionError({ seat, type: 'discard', tileId, riichi }, '손에 없는 패')
  const declared = riichi ? (isFirstTurn(state, seat) ? 'double' : 'riichi') : 'none'
  const discarded = furitenAfterOwnDiscard({
    ...player,
    hand: player.hand.filter((candidate) => candidate.id !== tileId),
    pond: [...player.pond, { tile, called: false, riichi }],
    // 이펫츠는 리치 후 자기 다음 타패까지다.
    ippatsu: false,
  })
  const last: LastDiscard = { seat, tile, riichi: declared }
  const next: RoundState = { ...withPlayer(state, seat, discarded), drawn: null, lastDiscard: last }
  const options = callOptionsAfterDiscard(next)
  if (Object.keys(options).length === 0) return resolvePassedDiscard(next, last)
  return { ...next, phase: 'awaitCall', pendingCalls: { options, responses: {} } }
}

function finishWin(state: RoundState, win: WinRecord | null): RoundState {
  if (win === null) throw new Error('합법으로 판정된 화료의 점수를 다시 구하지 못했습니다')
  return endRound(state, settleWin(state, win))
}

/** 방총자 다음 자리부터 순서대로 첫 론. 여러 명 론(더블론)은 Task 8 에서 처리한다. */
function firstRonSeat(state: RoundState, discarder: Seat): Seat | null {
  for (let offset = 1; offset < SEATS.length; offset++) {
    const seat = ((discarder + offset) % SEATS.length) as Seat
    if (state.pendingCalls?.responses[seat]?.type === 'ron') return seat
  }
  return null
}

function applyResponse(state: RoundState, action: RoundAction): RoundState {
  const pending = state.pendingCalls
  const last = state.lastDiscard
  if (pending === null || last === null) throw new IllegalActionError(action, '응답할 타패가 없음')
  const responses = { ...pending.responses, [action.seat]: action }
  const next: RoundState = { ...state, pendingCalls: { ...pending, responses } }
  const waiting = SEATS.some((seat) => pending.options[seat] !== undefined && responses[seat] === undefined)
  if (waiting) return next
  const ronSeat = firstRonSeat(next, last.seat)
  if (ronSeat === null) return resolvePassedDiscard(next, last)
  return finishWin(next, ronWin(next, ronSeat))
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
      return finishWin(logged, tsumoWin(logged, action.seat))
    case 'ron':
    case 'pass':
      return applyResponse(logged, action)
    default:
      throw new IllegalActionError(action, '아직 지원하지 않는 행동')
  }
}
