import { isHonor, isTerminal, isYaochu, numberOf, type TileKind } from '../tiles/tile'
import { distinctKinds, pairKind, setBlocks, type SetBlock } from './blocks'
import type { WinContext } from './context'
import type { YakuDef } from './types'

const FIRST_DRAGON = 31
const LAST_DRAGON = 33
const LOW_SHUNTSU_START = 1
const HIGH_SHUNTSU_START = 7
const DRAGONS_FOR_SHOUSANGEN = 2

function blockHasYaochu(block: SetBlock): boolean {
  if (block.type === 'koutsu') return isYaochu(block.first)
  const start = numberOf(block.first)
  return start === LOW_SHUNTSU_START || start === HIGH_SHUNTSU_START
}

interface TerminalProfile {
  everyBlockHasYaochu: boolean
  hasHonor: boolean
  hasShuntsu: boolean
}

function terminalProfile(ctx: WinContext): TerminalProfile | null {
  const blocks = setBlocks(ctx)
  const pair = pairKind(ctx)
  if (blocks === null || pair === null) return null
  return {
    everyBlockHasYaochu: isYaochu(pair) && blocks.every(blockHasYaochu),
    hasHonor: distinctKinds(ctx).some(isHonor),
    hasShuntsu: blocks.some((block) => block.type === 'shuntsu'),
  }
}

function isChanta(ctx: WinContext): boolean {
  const profile = terminalProfile(ctx)
  return profile !== null && profile.everyBlockHasYaochu && profile.hasHonor && profile.hasShuntsu
}

function isJunchan(ctx: WinContext): boolean {
  const profile = terminalProfile(ctx)
  return profile !== null && profile.everyBlockHasYaochu && !profile.hasHonor && profile.hasShuntsu
}

function isHonroutou(ctx: WinContext): boolean {
  if (ctx.shape.kind === 'kokushi') return false
  const kinds = distinctKinds(ctx)
  return kinds.every(isYaochu) && kinds.some(isHonor) && kinds.some(isTerminal)
}

function isDragon(kind: TileKind): boolean {
  return kind >= FIRST_DRAGON && kind <= LAST_DRAGON
}

function isShousangen(ctx: WinContext): boolean {
  const pair = pairKind(ctx)
  if (pair === null || !isDragon(pair)) return false
  const dragonKoutsu = (setBlocks(ctx) ?? []).filter((b) => b.type === 'koutsu' && isDragon(b.first))
  return dragonKoutsu.length === DRAGONS_FOR_SHOUSANGEN
}

export const TERMINAL_YAKU: readonly YakuDef[] = [
  { id: 'chanta', han: 2, openHan: 1, detect: isChanta },
  { id: 'junchan', han: 3, openHan: 2, detect: isJunchan },
  { id: 'honroutou', han: 2, openHan: 2, detect: isHonroutou },
  { id: 'shousangen', han: 2, openHan: 2, detect: isShousangen },
]
