import { COPIES_PER_KIND, countAt, toCounts } from '../hand/counts'
import type { Tile, TileKind } from '../tiles/tile'
import { drawRinshan, flipKanDora } from './draw'
import { clearIppatsu, withPlayer } from './flow'
import { waitKindsOf } from './furiten'
import { SEATS } from './roundSetup'
import type { Meld, PlayerState, RoundAction, RoundState, Seat } from './types'

export const MAX_KANS = 4

export function isKanMeld(meld: Meld): boolean {
  return meld.type === 'minkan' || meld.type === 'ankan' || meld.type === 'kakan'
}

/** 이 국에서 모든 자리가 한 깡의 합. */
export function countKans(state: RoundState): number {
  return SEATS.reduce<number>((sum, seat) => sum + state.players[seat].melds.filter(isKanMeld).length, 0)
}

function sameKinds(a: readonly TileKind[], b: readonly TileKind[]): boolean {
  return a.length === b.length && a.every((kind, index) => kind === b[index])
}

/** 리치 후 안깡은 대기가 그대로일 때만 된다. 대기가 바뀌면 리치 때 약속한 손이 달라진다. */
function keepsRiichiWaits(player: PlayerState, kind: TileKind): boolean {
  const quad = player.hand.filter((tile) => tile.kind === kind)
  const rest = player.hand.filter((tile) => tile.kind !== kind)
  const melds: Meld[] = [...player.melds, { type: 'ankan', tiles: quad, calledFrom: null }]
  return sameKinds(waitKindsOf(rest, melds), player.waits)
}

function ankanKinds(player: PlayerState, drawn: Tile): TileKind[] {
  const counts = toCounts(player.hand.map((tile) => tile.kind))
  const quads = counts.flatMap((count, kind) => (count === COPIES_PER_KIND ? [kind] : []))
  if (player.riichi === 'none') return quads
  // 리치 후에는 손을 바꿀 수 없으므로 방금 쯔모한 패로 만드는 안깡만 본다.
  return quads.filter((kind) => kind === drawn.kind && keepsRiichiWaits(player, kind))
}

function kakanKinds(player: PlayerState): TileKind[] {
  const counts = toCounts(player.hand.map((tile) => tile.kind))
  return player.melds
    .filter((meld) => meld.type === 'pon')
    .map((meld) => meld.tiles[0]?.kind)
    .filter((kind): kind is TileKind => kind !== undefined && countAt(counts, kind) > 0)
}

/**
 * 자기 차례의 안깡·가깡 선택지. 쯔모(린샹 포함)한 직후에만 되므로 치·퐁 직후에는 없다.
 * 패산이 비었거나(해저 뒤) 이 국에서 이미 4깡이면 없다.
 */
export function kanActions(state: RoundState, seat: Seat): RoundAction[] {
  const drawn = state.drawn
  if (state.phase !== 'awaitDiscard' || state.turn !== seat || drawn === null) return []
  if (state.wall.live.length === 0 || countKans(state) >= MAX_KANS) return []
  const player = state.players[seat]
  return [
    ...ankanKinds(player, drawn).map((kind): RoundAction => ({ seat, type: 'ankan', kind })),
    ...kakanKinds(player).map((kind): RoundAction => ({ seat, type: 'kakan', kind })),
  ]
}

/** 안깡을 울음으로 옮기고 창깡(국사무쌍) 응답을 기다릴 깡 패를 남긴다. */
export function declareAnkan(state: RoundState, seat: Seat, kind: TileKind): RoundState {
  const player = state.players[seat]
  const quad = player.hand.filter((tile) => tile.kind === kind)
  const tile = quad[quad.length - 1]
  if (tile === undefined) throw new Error(`안깡할 패가 손에 없습니다: ${kind}`)
  const meld: Meld = { type: 'ankan', tiles: quad, calledFrom: null, kanOrder: countKans(state) + 1 }
  const hand = player.hand.filter((candidate) => candidate.kind !== kind)
  const next = withPlayer(state, seat, { ...player, hand, melds: [...player.melds, meld] })
  return { ...next, kanClaim: { seat, tile, type: 'ankan' } }
}

/** 퐁 자리에 넷째 패를 더한다(울음 순서는 그대로). 창깡 응답을 기다릴 깡 패를 남긴다. */
export function declareKakan(state: RoundState, seat: Seat, kind: TileKind): RoundState {
  const player = state.players[seat]
  const tile = player.hand.find((candidate) => candidate.kind === kind)
  if (tile === undefined) throw new Error(`가깡할 패가 손에 없습니다: ${kind}`)
  const kanOrder = countKans(state) + 1
  const melds = player.melds.map((meld): Meld =>
    meld.type === 'pon' && meld.tiles[0]?.kind === kind
      ? { ...meld, type: 'kakan', tiles: [...meld.tiles, tile], kanOrder }
      : meld,
  )
  const hand = player.hand.filter((candidate) => candidate.id !== tile.id)
  const next = withPlayer(state, seat, { ...player, hand, melds })
  return { ...next, kanClaim: { seat, tile, type: 'kakan' } }
}

/**
 * 깡 확정: 깡도라를 바로 열고(KML 절차) 왕패에서 린샹패를 쯔모한다.
 * 깡도 울음이므로 모든 일발이 사라지고 이후 더블 리치·천화·지화·구종구패는 없다.
 */
export function completeKan(state: RoundState, seat: Seat): RoundState {
  const { tile, wall } = drawRinshan(flipKanDora(state.wall))
  const player = state.players[seat]
  const next = withPlayer(clearIppatsu(state), seat, { ...player, ippatsu: false, hand: [...player.hand, tile] })
  return {
    ...next,
    wall,
    drawn: tile,
    turn: seat,
    phase: 'awaitDiscard',
    pendingCalls: null,
    kanClaim: null,
    callMade: true,
    rinshan: true,
    kuikae: [],
  }
}
