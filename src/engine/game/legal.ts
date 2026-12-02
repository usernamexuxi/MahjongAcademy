import { COPIES_PER_KIND, toCounts } from '../hand/counts'
import { shanten } from '../hand/shanten'
import { evaluateWin, type WinInput } from '../scoring/evaluate'
import type { Tile, TileKind } from '../tiles/tile'
import { doraIndicators, uraIndicators } from './draw'
import { isFuriten, waitKindsOf } from './furiten'
import { SEATS } from './roundSetup'
import type { PlayerState, RoundAction, RoundState, Seat, WinRecord } from './types'

const EAST: TileKind = 27
const RIICHI_MIN_LIVE_TILES = 4

export function seatWindOf(state: RoundState, seat: Seat): TileKind {
  return EAST + ((seat - state.dealer + 4) % 4)
}

/** 울음이 한 번도 없었고 이 자리가 아직 한 장도 버리지 않았다(더블 리치·천화·지화의 조건). */
export function isFirstTurn(state: RoundState, seat: Seat): boolean {
  return !state.callMade && state.players[seat].pond.length === 0
}

interface WinAttempt {
  seat: Seat
  tile: Tile
  isTsumo: boolean
}

function winInput(state: RoundState, attempt: WinAttempt): WinInput {
  const { seat, tile, isTsumo } = attempt
  const player = state.players[seat]
  const lastTileDrawn = state.wall.live.length === 0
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
      haitei: isTsumo && lastTileDrawn,
      houtei: !isTsumo && lastTileDrawn,
      rinshan: false,
      chankan: false,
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
  const from = attempt.isTsumo ? null : (state.lastDiscard?.seat ?? null)
  return { seat: attempt.seat, from, score, uraIndicators: input.uraIndicators }
}

/** 방금 쯔모한 패로 화료할 수 있으면 그 점수. 역이 없으면 null(후리텐은 쯔모를 막지 않는다). */
export function tsumoWin(state: RoundState, seat: Seat): WinRecord | null {
  if (state.phase !== 'awaitDiscard' || state.turn !== seat || state.drawn === null) return null
  return scoreWin(state, { seat, tile: state.drawn, isTsumo: true })
}

/** 마지막 타패로 론할 수 있으면 그 점수. 후리텐·대기 아님·역 없음이면 null. */
export function ronWin(state: RoundState, seat: Seat): WinRecord | null {
  const last = state.lastDiscard
  if (last === null || last.seat === seat || isFuriten(state, seat)) return null
  if (!state.players[seat].waits.includes(last.tile.kind)) return null
  return scoreWin(state, { seat, tile: last.tile, isTsumo: false })
}

/** 타패 직후 각 자리가 고를 수 있는 선언. 지금은 론만 있고, 울음은 같은 자리에 더해진다. */
export function callOptionsAfterDiscard(state: RoundState): Partial<Record<Seat, RoundAction[]>> {
  const options: Partial<Record<Seat, RoundAction[]>> = {}
  for (const seat of SEATS) {
    if (ronWin(state, seat) === null) continue
    options[seat] = [
      { seat, type: 'ron' },
      { seat, type: 'pass' },
    ]
  }
  return options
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
  const rest = player.hand.filter((tile) => tile.id !== discard.id)
  const counts = toCounts(rest.map((tile) => tile.kind))
  if (shanten(counts, player.melds.length).min !== 0) return false
  // 넉 장 쥔 kind 가 없으면 화료패는 반드시 남아 있으므로, 무거운 대기 계산은 형식 텐파이 의심일 때만 한다.
  if (counts.every((count) => count < COPIES_PER_KIND)) return true
  return waitKindsOf(rest, player.melds.length).length > 0
}

function riichiKindsOf(player: PlayerState): Set<TileKind> {
  const kinds = new Set<TileKind>()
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
  const plain: RoundAction[] = player.hand.map((tile) => ({ seat, type: 'discard', tileId: tile.id, riichi: false }))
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
  return [...discardActions(state, seat), ...tsumo]
}
