import { countAt, KINDS_PER_SUIT, SUIT_FIRSTS, totalOf } from '../hand/counts'
import { isHonor, isTerminal, type TileKind } from '../tiles/tile'
import { distinctKinds, pairKind, setBlocks } from './blocks'
import type { WinContext } from './context'
import type { YakuDef } from './types'

const YAKUMAN_HAN = 13
const FIRST_WIND: TileKind = 27
const LAST_WIND: TileKind = 30
const FIRST_DRAGON: TileKind = 31
const LAST_DRAGON: TileKind = 33
const HATSU: TileKind = 32
const GREEN_SOUZU: readonly TileKind[] = [19, 20, 21, 23, 25]
const CHUUREN_BASE = [3, 1, 1, 1, 1, 1, 1, 1, 3]
const CHUUREN_HAND_SIZE = 14
const SUUANKOU_COUNT = 4
const SUUKANTSU_COUNT = 4
const WIND_KOUTSU_FOR_SHOUSUUSHII = 3
const DRAGON_KOUTSU_FOR_DAISANGEN = 3

function koutsuInRange(ctx: WinContext, first: TileKind, last: TileKind): number {
  const blocks = setBlocks(ctx) ?? []
  return blocks.filter((b) => b.type === 'koutsu' && b.first >= first && b.first <= last).length
}

function isKokushi(ctx: WinContext): boolean {
  return ctx.shape.kind === 'kokushi'
}

function isSuuankou(ctx: WinContext): boolean {
  return (setBlocks(ctx) ?? []).filter((block) => block.concealed).length === SUUANKOU_COUNT
}

function isShousuushii(ctx: WinContext): boolean {
  const pair = pairKind(ctx)
  if (pair === null || pair < FIRST_WIND || pair > LAST_WIND) return false
  return koutsuInRange(ctx, FIRST_WIND, LAST_WIND) === WIND_KOUTSU_FOR_SHOUSUUSHII
}

function isTsuuiisou(ctx: WinContext): boolean {
  return ctx.shape.kind !== 'kokushi' && distinctKinds(ctx).every(isHonor)
}

function isChinroutou(ctx: WinContext): boolean {
  return ctx.shape.kind !== 'kokushi' && distinctKinds(ctx).every(isTerminal)
}

function isRyuuiisou(ctx: WinContext): boolean {
  return distinctKinds(ctx).every((kind) => GREEN_SOUZU.includes(kind) || kind === HATSU)
}

function isChuuren(ctx: WinContext): boolean {
  if (ctx.melds.length > 0 || totalOf(ctx.closedCounts) !== CHUUREN_HAND_SIZE) return false
  const suitFirst = SUIT_FIRSTS.find((first) => ctx.closedCounts.slice(first, first + KINDS_PER_SUIT).some((c) => c > 0))
  if (suitFirst === undefined) return false
  const inSuit = ctx.closedCounts.slice(suitFirst, suitFirst + KINDS_PER_SUIT)
  const suitTotal = inSuit.reduce((sum, count) => sum + count, 0)
  return suitTotal === CHUUREN_HAND_SIZE && CHUUREN_BASE.every((need, index) => countAt(inSuit, index) >= need)
}

function isSuukantsu(ctx: WinContext): boolean {
  return ctx.melds.filter((meld) => meld.type !== 'chi' && meld.type !== 'pon').length === SUUKANTSU_COUNT
}

function yakuman(id: YakuDef['id'], detect: YakuDef['detect'], closedOnly = false): YakuDef {
  return { id, han: YAKUMAN_HAN, openHan: closedOnly ? null : YAKUMAN_HAN, yakuman: 1, detect }
}

// 대사희도 역만 1이다. 더블 역만을 인정하지 않는 규칙(spec §6)이라 소사희와 같은 값이다.
export const YAKUMAN_YAKU: readonly YakuDef[] = [
  yakuman('kokushi', isKokushi, true),
  yakuman('suuankou', isSuuankou, true),
  yakuman('daisangen', (ctx) => koutsuInRange(ctx, FIRST_DRAGON, LAST_DRAGON) === DRAGON_KOUTSU_FOR_DAISANGEN),
  yakuman('shousuushii', isShousuushii),
  yakuman('daisuushii', (ctx) => koutsuInRange(ctx, FIRST_WIND, LAST_WIND) === LAST_WIND - FIRST_WIND + 1),
  yakuman('tsuuiisou', isTsuuiisou),
  yakuman('chinroutou', isChinroutou),
  yakuman('ryuuiisou', isRyuuiisou),
  yakuman('chuuren', isChuuren, true),
  yakuman('suukantsu', isSuukantsu),
  yakuman('tenhou', (ctx) => ctx.firstTurnTsumo && ctx.isDealer && ctx.isTsumo, true),
  yakuman('chiihou', (ctx) => ctx.firstTurnTsumo && !ctx.isDealer && ctx.isTsumo, true),
]

