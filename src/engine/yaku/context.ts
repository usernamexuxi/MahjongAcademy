import type { Meld } from '../game/types'
import type { Counts } from '../hand/counts'
import type { Decomposition } from '../hand/decompose'
import type { RuleSet } from '../rules/ruleset'
import type { TileKind } from '../tiles/tile'

export type WinShape =
  | { kind: 'standard'; decomposition: Decomposition; winBlockIndex: number | 'pair' }
  | { kind: 'chiitoi' }
  | { kind: 'kokushi' }

export interface WinContext {
  shape: WinShape
  /** 화료패를 포함한 닫힌 손의 장수. 울음 패는 들어 있지 않다. */
  closedCounts: Counts
  melds: Meld[]
  winTile: TileKind
  isTsumo: boolean
  seatWind: TileKind
  roundWind: TileKind
  riichi: 'none' | 'riichi' | 'double'
  ippatsu: boolean
  haitei: boolean
  houtei: boolean
  rinshan: boolean
  chankan: boolean
  /** 천화·지화 판정용. 첫 순 안에 남의 울음 없이 쯔모했는가. */
  firstTurnTsumo: boolean
  isDealer: boolean
  rules: RuleSet
}

/** 멘젠은 안깡 외의 울음이 없는 상태다. */
export function isMenzen(ctx: WinContext): boolean {
  return ctx.melds.every((meld) => meld.type === 'ankan')
}

/** 닫힌 분해의 커쯔와 울음·깡을 합친 커쯔·깡쯔 kind 목록. */
export function tripletKinds(ctx: WinContext): TileKind[] {
  const fromHand =
    ctx.shape.kind === 'standard'
      ? ctx.shape.decomposition.blocks.filter((b) => b.type === 'koutsu').map((b) => b.first)
      : []
  const fromMelds = ctx.melds
    .filter((meld) => meld.type !== 'chi')
    .map((meld) => meld.tiles[0]?.kind)
    .filter((kind): kind is TileKind => kind !== undefined)
  return [...fromHand, ...fromMelds]
}
