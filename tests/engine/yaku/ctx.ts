import type { Meld, MeldType } from '../../../src/engine/game/types'
import { toCounts } from '../../../src/engine/hand/counts'
import { decomposeStandard } from '../../../src/engine/hand/decompose'
import { STANDARD_RULES } from '../../../src/engine/rules/ruleset'
import { parseKinds, parseTiles } from '../../../src/engine/tiles/notation'
import type { WinContext } from '../../../src/engine/yaku/context'

const EAST = 27
const SOUTH = 28

export interface MeldSpec {
  type: MeldType
  tiles: string
}

export type CtxOverrides = Partial<Omit<WinContext, 'melds' | 'winTile' | 'closedCounts'>> & {
  melds?: MeldSpec[]
  /** 분해가 여러 개일 때 몇 번째를 쓸지. 기본은 화료패를 품은 첫 분해. */
  decompositionIndex?: number
}

function toMeld({ type, tiles }: MeldSpec): Meld {
  return { type, tiles: parseTiles(tiles), calledFrom: type === 'ankan' ? null : 1 }
}

/**
 * closed 는 화료패를 포함한 닫힌 손 표기, win 은 화료패 한 장 표기다.
 * 모양은 표준형으로 분해해 화료패가 든 자리를 찾는다. 분해가 안 되면 예외를 던진다.
 */
export function standardCtx(closed: string, win: string, overrides: CtxOverrides = {}): WinContext {
  const { melds = [], decompositionIndex, ...rest } = overrides
  const closedCounts = toCounts(parseKinds(closed))
  const winTile = parseKinds(win)[0]
  if (winTile === undefined) throw new Error(`화료패 표기가 비었습니다: ${win}`)
  const decompositions = decomposeStandard(closedCounts)
  const decomposition = decompositions[decompositionIndex ?? 0]
  if (decomposition === undefined) throw new Error(`분해되지 않는 손입니다: ${closed}`)
  const blockIndex = decomposition.blocks.findIndex((block) =>
    block.type === 'shuntsu'
      ? winTile >= block.first && winTile < block.first + 3
      : winTile === block.first,
  )
  const winBlockIndex = decomposition.pair === winTile && blockIndex < 0 ? 'pair' : blockIndex
  if (winBlockIndex !== 'pair' && winBlockIndex < 0) throw new Error(`화료패가 어느 몸통에도 없습니다: ${win}`)
  return baseCtx({
    shape: { kind: 'standard', decomposition, winBlockIndex },
    closedCounts,
    melds: melds.map(toMeld),
    winTile,
    ...rest,
  })
}

export function chiitoiCtx(closed: string, win: string, overrides: CtxOverrides = {}): WinContext {
  const { melds = [], ...rest } = overrides
  const winTile = parseKinds(win)[0]
  if (winTile === undefined) throw new Error(`화료패 표기가 비었습니다: ${win}`)
  return baseCtx({
    shape: { kind: 'chiitoi' },
    closedCounts: toCounts(parseKinds(closed)),
    melds: melds.map(toMeld),
    winTile,
    ...rest,
  })
}

type RequiredCtxParts = Pick<WinContext, 'shape' | 'closedCounts' | 'melds' | 'winTile'>

function baseCtx(parts: RequiredCtxParts & Partial<WinContext>): WinContext {
  return {
    isTsumo: false,
    seatWind: SOUTH,
    roundWind: EAST,
    riichi: 'none',
    ippatsu: false,
    haitei: false,
    houtei: false,
    rinshan: false,
    chankan: false,
    firstTurnTsumo: false,
    isDealer: false,
    rules: STANDARD_RULES,
    ...parts,
  }
}

/** 국사무쌍 모양. closed 는 화료패를 포함한 14장 표기다. */
export function kokushiCtx(closed: string, win: string, overrides: CtxOverrides = {}): WinContext {
  const { melds = [], ...rest } = overrides
  const winTile = parseKinds(win)[0]
  if (winTile === undefined) throw new Error(`화료패 표기가 비었습니다: ${win}`)
  return baseCtx({
    shape: { kind: 'kokushi' },
    closedCounts: toCounts(parseKinds(closed)),
    melds: melds.map(toMeld),
    winTile,
    ...rest,
  })
}
