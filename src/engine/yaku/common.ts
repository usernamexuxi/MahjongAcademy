import { countAt, KIND_COUNT } from '../hand/counts'
import { isYaochu, numberOf, type TileKind } from '../tiles/tile'
import { isMenzen, type WinContext } from './context'
import type { YakuDef } from './types'

const FIRST_NUMBER = 1
const LAST_SHUNTSU_START_NUMBER = 7
const MIDDLE_POSITION = 1
const UPPER_POSITION = 2
const FIRST_DRAGON = 31
const LAST_DRAGON = 33
const IDENTICAL_SHUNTSU_COUNT = 2

function isYakuhaiKind(kind: TileKind, ctx: WinContext): boolean {
  return (kind >= FIRST_DRAGON && kind <= LAST_DRAGON) || kind === ctx.seatWind || kind === ctx.roundWind
}

/** 화료패가 들어간 슌쯔가 양면 대기였는지. 간짱·변짱·단기는 아니다. */
function wonOnRyanmen(ctx: WinContext): boolean {
  if (ctx.shape.kind !== 'standard') return false
  const { decomposition, winBlockIndex } = ctx.shape
  if (winBlockIndex === 'pair') return false
  const block = decomposition.blocks[winBlockIndex]
  if (block === undefined || block.type !== 'shuntsu') return false
  const position = ctx.winTile - block.first
  if (position < 0 || position > UPPER_POSITION || position === MIDDLE_POSITION) return false
  const startNumber = numberOf(block.first)
  // 12 에서 3, 89 에서 7 을 기다리는 변짱은 기다릴 수 있는 패가 한쪽뿐이라 양면이 아니다.
  if (position === UPPER_POSITION && startNumber === FIRST_NUMBER) return false
  if (position === 0 && startNumber === LAST_SHUNTSU_START_NUMBER) return false
  return true
}

function isPinfu(ctx: WinContext): boolean {
  // 깡은 멘젠이어도 부수가 붙어 핑후의 고정 20·30부와 맞지 않는다.
  if (ctx.shape.kind !== 'standard' || ctx.melds.length > 0) return false
  const { decomposition } = ctx.shape
  if (!decomposition.blocks.every((block) => block.type === 'shuntsu')) return false
  if (isYakuhaiKind(decomposition.pair, ctx)) return false
  return wonOnRyanmen(ctx)
}

function isTanyao(ctx: WinContext): boolean {
  const hasCall = ctx.melds.some((meld) => meld.type !== 'ankan')
  if (hasCall && !ctx.rules.kuitan) return false
  const closedHasYaochu = ctx.closedCounts.some((count, kind) => count > 0 && isYaochu(kind))
  const meldHasYaochu = ctx.melds.some((meld) => meld.tiles.some((tile) => isYaochu(tile.kind)))
  return !closedHasYaochu && !meldHasYaochu
}

function isIipeikou(ctx: WinContext): boolean {
  if (ctx.shape.kind !== 'standard' || !isMenzen(ctx)) return false
  const shuntsuPerStart: number[] = new Array<number>(KIND_COUNT).fill(0)
  for (const block of ctx.shape.decomposition.blocks) {
    if (block.type === 'shuntsu') shuntsuPerStart[block.first] = countAt(shuntsuPerStart, block.first) + 1
  }
  return shuntsuPerStart.some((count) => count >= IDENTICAL_SHUNTSU_COUNT)
}

export const COMMON_YAKU: readonly YakuDef[] = [
  { id: 'riichi', han: 1, openHan: null, detect: (ctx) => ctx.riichi === 'riichi' },
  { id: 'doubleRiichi', han: 2, openHan: null, detect: (ctx) => ctx.riichi === 'double' },
  { id: 'ippatsu', han: 1, openHan: null, detect: (ctx) => ctx.riichi !== 'none' && ctx.ippatsu },
  { id: 'menzenTsumo', han: 1, openHan: null, detect: (ctx) => isMenzen(ctx) && ctx.isTsumo },
  { id: 'tanyao', han: 1, openHan: 1, detect: isTanyao },
  { id: 'pinfu', han: 1, openHan: null, detect: isPinfu },
  { id: 'iipeikou', han: 1, openHan: null, detect: isIipeikou },
]
