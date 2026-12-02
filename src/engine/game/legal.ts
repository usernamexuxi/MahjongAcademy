import { toCounts } from '../hand/counts'
import { shanten } from '../hand/shanten'
import { evaluateWin, type WinInput } from '../scoring/evaluate'
import type { Tile, TileKind } from '../tiles/tile'
import { canKyuushu } from './abortive'
import { doraIndicators, uraIndicators } from './draw'
import { isFirstTurn } from './flow'
import { hasRealWait, isFuriten } from './furiten'
import { kanActions } from './kan'
import { liableSeat } from './liability'
import type { PlayerState, RoundAction, RoundState, Seat, WinRecord } from './types'

const EAST: TileKind = 27
const RIICHI_MIN_LIVE_TILES = 4

export function seatWindOf(state: RoundState, seat: Seat): TileKind {
  return EAST + ((seat - state.dealer + 4) % 4)
}

interface WinAttempt {
  seat: Seat
  tile: Tile
  /** 쯔모면 null. */
  from: Seat | null
  chankan: boolean
}

function winInput(state: RoundState, attempt: WinAttempt): WinInput {
  const { seat, tile, chankan } = attempt
  const isTsumo = attempt.from === null
  const player = state.players[seat]
  const lastTileDrawn = state.wall.live.length === 0
  // 영상패는 왕패에서 오므로 패산이 비어도 해저가 아니다.
  const rinshan = isTsumo && state.rinshan
  return {
    closedTiles: isTsumo ? player.hand : [...player.hand, tile],
    melds: player.melds,
    winTile: tile,
    doraIndicators: doraIndicators(state.wall),
    uraIndicators: player.riichi === 'none' ? [] : uraIndicators(state.wall),
    situation: {
      isTsumo,
      seatWind: seatWindOf(state, seat),
      roundWind: state.roundWind,
      riichi: player.riichi,
      ippatsu: player.ippatsu,
      haitei: isTsumo && lastTileDrawn && !rinshan,
      houtei: !isTsumo && lastTileDrawn && !chankan,
      rinshan,
      chankan,
      firstTurnTsumo: isTsumo && isFirstTurn(state, seat),
      isDealer: seat === state.dealer,
    },
    rules: state.rules,
  }
}

function scoreWin(state: RoundState, attempt: WinAttempt): WinRecord | null {
  const input = winInput(state, attempt)
  const score = evaluateWin(input)
  if (score === null) return null
  const liable = liableSeat(
    state.players[attempt.seat].melds,
    score.yaku.map((yaku) => yaku.id),
  )
  return { seat: attempt.seat, from: attempt.from, score, uraIndicators: input.uraIndicators, liable }
}

/** 방금 쯔모한 패로 화료할 수 있으면 그 점수. 역이 없으면 null(후리텐은 쯔모를 막지 않는다). */
export function tsumoWin(state: RoundState, seat: Seat): WinRecord | null {
  if (state.phase !== 'awaitDiscard' || state.turn !== seat || state.drawn === null) return null
  return scoreWin(state, { seat, tile: state.drawn, from: null, chankan: false })
}

/** 론 대상: 창깡을 기다리는 깡 패가 있으면 그것, 아니면 마지막 타패. */
function ronTarget(state: RoundState): { seat: Seat; tile: Tile; chankan: boolean } | null {
  if (state.kanClaim !== null) return { seat: state.kanClaim.seat, tile: state.kanClaim.tile, chankan: true }
  const last = state.lastDiscard
  return last === null ? null : { seat: last.seat, tile: last.tile, chankan: false }
}

/**
 * 마지막 타패(또는 가깡·안깡한 패)로 론할 수 있으면 그 점수. 후리텐·대기 아님·역 없음이면 null.
 * 안깡한 패는 국사무쌍으로만 론할 수 있다.
 */
export function ronWin(state: RoundState, seat: Seat): WinRecord | null {
  const target = ronTarget(state)
  if (target === null || target.seat === seat || isFuriten(state, seat)) return null
  if (!state.players[seat].waits.includes(target.tile.kind)) return null
  const win = scoreWin(state, { seat, tile: target.tile, from: target.seat, chankan: target.chankan })
  if (state.kanClaim?.type === 'ankan' && !win?.score.yaku.some((yaku) => yaku.id === 'kokushi')) return null
  return win
}

function canDeclareRiichi(state: RoundState, seat: Seat): boolean {
  const player = state.players[seat]
  return (
    player.riichi === 'none' &&
    player.melds.every((meld) => meld.type === 'ankan') &&
    state.scores[seat] >= state.rules.riichiStick &&
    state.wall.live.length >= RIICHI_MIN_LIVE_TILES
  )
}

function leavesTenpai(player: PlayerState, discard: Tile): boolean {
  return hasRealWait(
    player.hand.filter((tile) => tile.id !== discard.id),
    player.melds,
  )
}

function riichiKindsOf(player: PlayerState): Set<TileKind> {
  const kinds = new Set<TileKind>()
  // 패를 더해도 샹텐은 늘지 않으므로 14장이 1샹텐 이상이면 무엇을 버려도 텐파이가 아니다.
  // 멘젠 타패마다 후보 kind 수만큼 샹텐을 구하던 것이 무작위 대국 시험 시간의 대부분이었다.
  if (shanten(toCounts(player.hand.map((tile) => tile.kind)), player.melds.length).min > 0) return kinds
  for (const tile of player.hand) {
    if (!kinds.has(tile.kind) && leavesTenpai(player, tile)) kinds.add(tile.kind)
  }
  return kinds
}

function discardActions(state: RoundState, seat: Seat): RoundAction[] {
  const player = state.players[seat]
  if (player.riichi !== 'none') {
    // 리치 후에는 손을 바꿀 수 없으므로 쯔모한 패만 버린다.
    return state.drawn === null ? [] : [{ seat, type: 'discard', tileId: state.drawn.id, riichi: false }]
  }
  const plain: RoundAction[] = player.hand
    .filter((tile) => !state.kuikae.includes(tile.kind))
    .map((tile) => ({ seat, type: 'discard', tileId: tile.id, riichi: false }))
  if (!canDeclareRiichi(state, seat)) return plain
  const riichiKinds = riichiKindsOf(player)
  const riichi: RoundAction[] = player.hand
    .filter((tile) => riichiKinds.has(tile.kind))
    .map((tile) => ({ seat, type: 'discard', tileId: tile.id, riichi: true }))
  return [...plain, ...riichi]
}

/** 이 자리가 지금 할 수 있는 행동 전부. 차례가 아니거나 국이 끝났으면 빈 배열. */
export function legalActions(state: RoundState, seat: Seat): RoundAction[] {
  if (state.phase === 'awaitCall') {
    const pending = state.pendingCalls
    if (pending === null || pending.responses[seat] !== undefined) return []
    return pending.options[seat] ?? []
  }
  if (state.phase !== 'awaitDiscard' || state.turn !== seat) return []
  const tsumo: RoundAction[] = tsumoWin(state, seat) === null ? [] : [{ seat, type: 'tsumo' }]
  const kyuushu: RoundAction[] = canKyuushu(state, seat) ? [{ seat, type: 'kyuushu' }] : []
  return [...discardActions(state, seat), ...kanActions(state, seat), ...tsumo, ...kyuushu]
}
