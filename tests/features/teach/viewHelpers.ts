import type { Meld, RoundAction, Seat } from '../../../src/engine/game/types'
import type { CallTarget, PlayerView } from '../../../src/engine/game/view'
import { parseTiles } from '../../../src/engine/tiles/notation'
import type { Tile } from '../../../src/engine/tiles/tile'

export interface MeldSpec {
  type: Meld['type']
  tiles: string
  from: Seat | null
}

export interface ViewSpec {
  hand: string
  /** 자기 차례에 방금 쯔모한 패. 손에도 넣는다. */
  drawn?: string
  melds?: MeldSpec[]
  ponds?: Partial<Record<Seat, string>>
  riichi?: PlayerView['riichi'][Seat]
  legal?: RoundAction[]
  doraIndicators?: string
  seatWind?: number
  wallRemaining?: number
  callTarget?: CallTarget | null
}

/**
 * 시험용 뷰. 모든 패를 한 번에 해석해 id 가 겹치지 않게 한다(같은 kind 는 합쳐 4장까지).
 * 엔진 국면으로 만들기 어려운 손(울음 넷)을 그대로 적기 위해 쓴다.
 */
export function makeView(spec: ViewSpec): PlayerView {
  const meldSpecs = spec.melds ?? []
  const pondSpecs = ([0, 1, 2, 3] as const).map((seat) => spec.ponds?.[seat] ?? '')
  const parts = [spec.hand, spec.drawn ?? '', ...meldSpecs.map((meld) => meld.tiles), ...pondSpecs]
  const all = parseTiles(parts.join(''))
  let offset = 0
  const take = (notation: string): Tile[] => {
    const count = notation === '' ? 0 : parseTiles(notation).length
    const tiles = all.slice(offset, offset + count)
    offset += count
    return tiles
  }
  const hand = take(spec.hand)
  const drawnTiles = take(spec.drawn ?? '')
  const melds: Meld[] = meldSpecs.map((meld) => ({ type: meld.type, tiles: take(meld.tiles), calledFrom: meld.from }))
  const ponds = pondSpecs.map((notation, seat) =>
    // 차례대로 돌아가며 버렸다고 보고 순서를 매긴다.
    take(notation).map((tile, turn) => ({ tile, called: false, riichi: false, order: turn * 4 + seat })),
  )
  return {
    seat: 0,
    hand: [...hand, ...drawnTiles],
    drawn: drawnTiles[0] ?? null,
    melds: { 0: melds, 1: [], 2: [], 3: [] },
    ponds: { 0: ponds[0] ?? [], 1: ponds[1] ?? [], 2: ponds[2] ?? [], 3: ponds[3] ?? [] },
    riichi: { 0: spec.riichi ?? 'none', 1: 'none', 2: 'none', 3: 'none' },
    doraIndicators: spec.doraIndicators === undefined ? [0] : parseTiles(spec.doraIndicators).map((tile) => tile.kind),
    matchLength: 'single',
    kuitan: true,
    wallRemaining: spec.wallRemaining ?? 40,
    scores: { 0: 25000, 1: 25000, 2: 25000, 3: 25000 },
    roundWind: 27,
    seatWind: spec.seatWind ?? 28,
    honba: 0,
    riichiSticks: 0,
    callTarget: spec.callTarget ?? null,
    legal: spec.legal ?? [],
  }
}

/** 뷰 밖에서 들어오는 한 장(남의 타패). 뷰의 패와 id 가 겹치지 않게 사본 번호를 고른다. */
export function looseTile(notation: string, copy = 3): Tile {
  const tile = parseTiles(notation)[0]
  if (tile === undefined) throw new Error(`패 표기가 비었습니다: ${notation}`)
  return { ...tile, id: tile.kind * 4 + copy }
}

export function kindOf(notation: string): number {
  const tile = parseTiles(notation)[0]
  if (tile === undefined) throw new Error(`패 표기가 비었습니다: ${notation}`)
  return tile.kind
}
