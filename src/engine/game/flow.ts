import type { TileKind } from '../tiles/tile'
import { drawFromLive } from './draw'
import { furitenAfterPassedTile } from './furiten'
import { SEATS } from './roundSetup'
import type { Settlement } from './settle'
import type { LastDiscard, PlayerState, RoundState, Seat } from './types'

export function nextSeat(seat: Seat): Seat {
  return ((seat + 1) % SEATS.length) as Seat
}

export function withPlayer(state: RoundState, seat: Seat, player: PlayerState): RoundState {
  return { ...state, players: { ...state.players, [seat]: player } }
}

/** 울음이 한 번도 없었고 이 자리가 아직 한 장도 버리지 않았다(더블 리치·천화·지화·구종구패의 조건). */
export function isFirstTurn(state: RoundState, seat: Seat): boolean {
  return !state.callMade && state.players[seat].pond.length === 0
}

export function endRound(state: RoundState, settlement: Settlement): RoundState {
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

export function drawFor(state: RoundState, seat: Seat): RoundState {
  const { tile, wall } = drawFromLive(state.wall)
  const player = state.players[seat]
  const next = withPlayer(state, seat, { ...player, hand: [...player.hand, tile] })
  return { ...next, wall, drawn: tile, turn: seat, phase: 'awaitDiscard', rinshan: false, kuikae: [] }
}

/** 리치 선언패가 론당하지 않고 지나간(또는 울린) 순간 리치가 성립하고 리치봉을 낸다. */
export function establishRiichi(state: RoundState, last: LastDiscard): RoundState {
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

/** from 자리가 내놓은 패(타패·깡 패)를 아무도 론하지 않았다. 그 패를 기다리던 사람은 후리텐이 된다. */
export function markPassedTile(state: RoundState, from: Seat, kind: TileKind): RoundState {
  let next = state
  for (const seat of SEATS) {
    if (seat === from) continue
    next = withPlayer(next, seat, furitenAfterPassedTile(next.players[seat], kind))
  }
  return next
}

/** 누가 울든(본인 안깡 포함) 모든 자리의 일발이 사라진다. */
export function clearIppatsu(state: RoundState): RoundState {
  let next = state
  for (const seat of SEATS) {
    if (next.players[seat].ippatsu) next = withPlayer(next, seat, { ...next.players[seat], ippatsu: false })
  }
  return next
}
