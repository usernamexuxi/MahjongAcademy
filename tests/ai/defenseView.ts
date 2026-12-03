import type { Meld, PondEntry, RoundAction, Seat } from '../../src/engine/game/types'
import type { PlayerView } from '../../src/engine/game/view'
import { parseTiles } from '../../src/engine/tiles/notation'
import type { Tile } from '../../src/engine/tiles/tile'

const SEATS: readonly Seat[] = [0, 1, 2, 3]

export interface PondSpec {
  tiles: string
  /** 몇 번째 패(0부터)로 리치했는가. 없으면 리치하지 않았다. */
  riichiAt?: number
}

export interface DefenseSpec {
  hand: string
  ponds?: Partial<Record<Seat, PondSpec>>
  /** 자리마다 퐁한 패(같은 패 3장 표기) 목록. */
  pons?: Partial<Record<Seat, string[]>>
  /** 없으면 도라 표시패를 두지 않는다(도라 규칙이 다른 시험에 끼어들지 않게). */
  doraIndicators?: string
  scores?: Record<Seat, number>
  wallRemaining?: number
  roundWind?: number
  seatWind?: number
  matchLength?: PlayerView['matchLength']
}

function pondOf(seat: Seat, tiles: readonly Tile[], riichiAt: number | undefined): PondEntry[] {
  // 차례대로 돌아가며 버렸다고 보고 순서를 매긴다(자리 0 → 1 → 2 → 3).
  return tiles.map((tile, turn) => ({ tile, called: false, riichi: turn === riichiAt, order: turn * 4 + seat }))
}

/** 수비 시험용 뷰. 모든 패를 한 번에 해석해 id 가 겹치지 않게 한다. 행동 목록은 비워 둔다. */
export function defenseView(spec: DefenseSpec): PlayerView {
  const ponSpecs = SEATS.map((seat) => spec.pons?.[seat] ?? [])
  const pondSpecs = SEATS.map((seat) => spec.ponds?.[seat])
  const parts = [spec.hand, ...ponSpecs.flat(), ...pondSpecs.map((pond) => pond?.tiles ?? '')]
  const all = parseTiles(parts.join(''))
  let offset = 0
  const take = (notation: string): Tile[] => {
    const tiles = all.slice(offset, offset + parseTiles(notation).length)
    offset += tiles.length
    return tiles
  }
  const hand = take(spec.hand)
  const melds = ponSpecs.map((pons) => pons.map((tiles): Meld => ({ type: 'pon', tiles: take(tiles), calledFrom: null })))
  const ponds = SEATS.map((seat) => pondOf(seat, take(pondSpecs[seat]?.tiles ?? ''), pondSpecs[seat]?.riichiAt))
  const riichi = (seat: Seat) => (pondSpecs[seat]?.riichiAt === undefined ? 'none' : 'riichi')
  return {
    seat: 0,
    hand,
    drawn: null,
    melds: { 0: melds[0] ?? [], 1: melds[1] ?? [], 2: melds[2] ?? [], 3: melds[3] ?? [] },
    ponds: { 0: ponds[0] ?? [], 1: ponds[1] ?? [], 2: ponds[2] ?? [], 3: ponds[3] ?? [] },
    riichi: { 0: riichi(0), 1: riichi(1), 2: riichi(2), 3: riichi(3) },
    doraIndicators: parseTiles(spec.doraIndicators ?? '').map((tile) => tile.kind),
    matchLength: spec.matchLength ?? 'south',
    kuitan: true,
    wallRemaining: spec.wallRemaining ?? 40,
    scores: spec.scores ?? { 0: 25000, 1: 25000, 2: 25000, 3: 25000 },
    roundWind: spec.roundWind ?? 27,
    seatWind: spec.seatWind ?? 27,
    honba: 0,
    riichiSticks: 0,
    callTarget: null,
    legal: [],
  }
}

export function kindOf(notation: string): number {
  const tile = parseTiles(notation)[0]
  if (tile === undefined) throw new Error(`패 표기가 비었습니다: ${notation}`)
  return tile.kind
}

/** 자기 차례: 손의 모든 패를 리치 없이 버릴 수 있다. */
export function onOwnTurn(view: PlayerView): PlayerView {
  const legal = view.hand.map((tile) => ({ seat: view.seat, type: 'discard' as const, tileId: tile.id, riichi: false }))
  return { ...view, drawn: view.hand[view.hand.length - 1] ?? null, legal }
}

export function discardedKind(view: PlayerView, action: RoundAction): number {
  if (action.type !== 'discard') throw new Error(`타패가 아닙니다: ${action.type}`)
  const tile = view.hand.find((candidate) => candidate.id === action.tileId)
  if (tile === undefined) throw new Error('손에 없는 패를 버렸습니다')
  return tile.kind
}
