import type { RuleSet } from '../rules/ruleset'
import type { Tile, TileKind } from '../tiles/tile'
import { doraIndicators } from './draw'
import { legalActions, seatWindOf } from './legal'
import type { Meld, PlayerState, RoundAction, RoundState, Seat } from './types'

/** 선언(론·울기)을 기다리는 패와 그 패를 내놓은 자리. 누구나 탁자에서 보는 정보다. */
export interface CallTarget {
  seat: Seat
  tile: Tile
}

/**
 * 한 자리가 탁자에서 볼 수 있는 것만 담은 상태. AI·화면은 RoundState 대신 이것만 받는다.
 * 남의 손패·쯔모패, 패산 순서, 왕패(영상패·뒷도라), 대기 캐시(PlayerState.waits)는 담지 않는다.
 */
export interface PlayerView {
  seat: Seat
  hand: Tile[]
  /** 자기 차례에 방금 쯔모한 패(hand 에도 들어 있다). 아니면 null. */
  drawn: Tile | null
  melds: Record<Seat, Meld[]>
  ponds: Record<Seat, PlayerState['pond']>
  riichi: Record<Seat, PlayerState['riichi']>
  doraIndicators: TileKind[]
  /** 대국 길이(규칙). 마지막 국에 가까운지 판단하는 데 쓴다. 누구나 아는 정보다. */
  matchLength: RuleSet['length']
  /** 쿠이탕(울어도 탕야오) 규칙. 울어서 탕야오를 노릴지 정하는 데 쓴다. 누구나 아는 정보다. */
  kuitan: boolean
  wallRemaining: number
  scores: Record<Seat, number>
  roundWind: TileKind
  seatWind: TileKind
  honba: number
  riichiSticks: number
  /** 선언 대기 중일 때의 대상 패. 퐁·치가 어떤 패로 되는지 알아야 고를 수 있다. 아니면 null. */
  callTarget: CallTarget | null
  legal: RoundAction[]
}

function perSeat<T>(pick: (seat: Seat) => T): Record<Seat, T> {
  return { 0: pick(0), 1: pick(1), 2: pick(2), 3: pick(3) }
}

function callTargetOf(state: RoundState): CallTarget | null {
  if (state.phase !== 'awaitCall') return null
  if (state.kanClaim !== null) return { seat: state.kanClaim.seat, tile: state.kanClaim.tile }
  const last = state.lastDiscard
  return last === null ? null : { seat: last.seat, tile: last.tile }
}

/** seat 자리에서 본 공개 정보. 원래 상태의 배열을 그대로 넘기지 않고 복사해 뷰를 고쳐도 상태가 바뀌지 않게 한다. */
export function toPlayerView(state: RoundState, seat: Seat): PlayerView {
  const ownTurn = state.phase === 'awaitDiscard' && state.turn === seat
  return {
    seat,
    hand: [...state.players[seat].hand],
    drawn: ownTurn ? state.drawn : null,
    melds: perSeat((s) => state.players[s].melds.map((meld) => ({ ...meld, tiles: [...meld.tiles] }))),
    ponds: perSeat((s) => state.players[s].pond.map((entry) => ({ ...entry }))),
    riichi: perSeat((s) => state.players[s].riichi),
    doraIndicators: doraIndicators(state.wall),
    matchLength: state.rules.length,
    kuitan: state.rules.kuitan,
    wallRemaining: state.wall.live.length,
    scores: { ...state.scores },
    roundWind: state.roundWind,
    seatWind: seatWindOf(state, seat),
    honba: state.honba,
    riichiSticks: state.riichiSticks,
    callTarget: callTargetOf(state),
    legal: legalActions(state, seat),
  }
}
