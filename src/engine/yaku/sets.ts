import { countAt, KIND_COUNT } from '../hand/counts'
import { isHonor, numberOf, suitOf } from '../tiles/tile'
import { setBlocks, type SetBlock } from './blocks'
import { isMenzen, type WinContext } from './context'
import type { YakuDef } from './types'

const SUIT_COUNT = 3
const ITTSU_STARTS = [1, 4, 7]
const SANANKOU_COUNT = 3
const SANKANTSU_COUNT = 3
const PEIKOU_PAIRS_FOR_RYANPEIKOU = 2

function blocksOfType(ctx: WinContext, type: SetBlock['type']): SetBlock[] {
  return (setBlocks(ctx) ?? []).filter((block) => block.type === type)
}

function suitsByNumber(blocks: SetBlock[]): Map<number, Set<string>> {
  const suits = new Map<number, Set<string>>()
  // 자패는 무늬 z 와 번호 1~7 을 갖지만 수패 숫자와 짝을 이룰 수 없다.
  for (const block of blocks.filter((b) => !isHonor(b.first))) {
    const number = numberOf(block.first)
    suits.set(number, (suits.get(number) ?? new Set<string>()).add(suitOf(block.first)))
  }
  return suits
}

function hasThreeSuits(blocks: SetBlock[]): boolean {
  return [...suitsByNumber(blocks).values()].some((suits) => suits.size === SUIT_COUNT)
}

function isIttsu(ctx: WinContext): boolean {
  const startsBySuit = new Map<string, Set<number>>()
  for (const block of blocksOfType(ctx, 'shuntsu')) {
    const suit = suitOf(block.first)
    startsBySuit.set(suit, (startsBySuit.get(suit) ?? new Set<number>()).add(numberOf(block.first)))
  }
  return [...startsBySuit.values()].some((starts) => ITTSU_STARTS.every((start) => starts.has(start)))
}

function isSanankou(ctx: WinContext): boolean {
  return (setBlocks(ctx) ?? []).filter((block) => block.concealed).length === SANANKOU_COUNT
}

function isSankantsu(ctx: WinContext): boolean {
  return (setBlocks(ctx) ?? []).filter((block) => block.quad).length === SANKANTSU_COUNT
}

function isToitoi(ctx: WinContext): boolean {
  const blocks = setBlocks(ctx)
  return blocks !== null && blocks.every((block) => block.type === 'koutsu')
}

function isRyanpeikou(ctx: WinContext): boolean {
  if (!isMenzen(ctx)) return false
  const perStart: number[] = new Array<number>(KIND_COUNT).fill(0)
  for (const block of blocksOfType(ctx, 'shuntsu')) {
    perStart[block.first] = countAt(perStart, block.first) + 1
  }
  const pairs = perStart.reduce((sum, count) => sum + Math.floor(count / 2), 0)
  return pairs === PEIKOU_PAIRS_FOR_RYANPEIKOU
}

export const SET_YAKU: readonly YakuDef[] = [
  { id: 'sanshoku', han: 2, openHan: 1, detect: (ctx) => hasThreeSuits(blocksOfType(ctx, 'shuntsu')) },
  { id: 'sanshokuDoukou', han: 2, openHan: 2, detect: (ctx) => hasThreeSuits(blocksOfType(ctx, 'koutsu')) },
  { id: 'ittsu', han: 2, openHan: 1, detect: isIttsu },
  { id: 'sanankou', han: 2, openHan: 2, detect: isSanankou },
  { id: 'sankantsu', han: 2, openHan: 2, detect: isSankantsu },
  { id: 'toitoi', han: 2, openHan: 2, detect: isToitoi },
  { id: 'ryanpeikou', han: 3, openHan: null, detect: isRyanpeikou },
  { id: 'chiitoitsu', han: 2, openHan: null, detect: (ctx) => ctx.shape.kind === 'chiitoi' },
]
