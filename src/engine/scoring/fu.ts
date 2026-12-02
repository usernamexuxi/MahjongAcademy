import { isYaochu, numberOf, type TileKind } from '../tiles/tile'
import { pairKind, setBlocks, type SetBlock } from '../yaku/blocks'
import { isMenzen, type WinContext } from '../yaku/context'
import type { YakuId } from '../yaku/types'

export type FuLabel =
  | 'base'
  | 'menzenRon'
  | 'tsumo'
  | 'openKoutsuSimple'
  | 'openKoutsuYaochu'
  | 'closedKoutsuSimple'
  | 'closedKoutsuYaochu'
  | 'openKanSimple'
  | 'openKanYaochu'
  | 'closedKanSimple'
  | 'closedKanYaochu'
  | 'pairYakuhai'
  | 'waitKanchan'
  | 'waitPenchan'
  | 'waitTanki'
  | 'chiitoi'
  | 'openPinfuMin'
  | 'roundUp'

export interface FuItem {
  label: FuLabel
  fu: number
}

export interface FuResult {
  total: number
  items: FuItem[]
}

const BASE_FU = 20
const MENZEN_RON_FU = 10
const TSUMO_FU = 2
const CHIITOI_FU = 25
const OPEN_PINFU_FU = 30
const WAIT_FU = 2
const DRAGON_PAIR_FU = 2
const WIND_PAIR_FU = 2
const FU_UNIT = 10
const FIRST_DRAGON = 31
const MIDDLE_POSITION = 1
const UPPER_POSITION = 2
const FIRST_NUMBER = 1
const LAST_SHUNTSU_START_NUMBER = 7

/** [단순패, 요구패] 순서. */
const KOUTSU_LABELS = {
  open: { koutsu: ['openKoutsuSimple', 'openKoutsuYaochu'], kan: ['openKanSimple', 'openKanYaochu'] },
  closed: { koutsu: ['closedKoutsuSimple', 'closedKoutsuYaochu'], kan: ['closedKanSimple', 'closedKanYaochu'] },
} as const satisfies Record<'open' | 'closed', Record<'koutsu' | 'kan', readonly [FuLabel, FuLabel]>>

const OPEN_KOUTSU_SIMPLE_FU = 2
const YAOCHU_FACTOR = 2
const CONCEALED_FACTOR = 2
const QUAD_FACTOR = 4

/** 밍커 단순패 2부에서 요구패면 ×2, 안커면 ×2, 깡이면 ×4 가 된다. */
function koutsuItem(block: SetBlock): FuItem {
  const yaochu = isYaochu(block.first)
  const fu =
    OPEN_KOUTSU_SIMPLE_FU *
    (yaochu ? YAOCHU_FACTOR : 1) *
    (block.concealed ? CONCEALED_FACTOR : 1) *
    (block.quad ? QUAD_FACTOR : 1)
  const labels = KOUTSU_LABELS[block.concealed ? 'closed' : 'open'][block.quad ? 'kan' : 'koutsu']
  return { label: labels[yaochu ? 1 : 0], fu }
}

function pairFu(pair: TileKind, ctx: WinContext): number {
  if (pair >= FIRST_DRAGON) return DRAGON_PAIR_FU
  const isSeat = pair === ctx.seatWind
  const isRound = pair === ctx.roundWind
  if (isSeat && isRound) return ctx.rules.doubleWindPairFu
  return isSeat || isRound ? WIND_PAIR_FU : 0
}

function waitLabel(ctx: WinContext): FuLabel | null {
  if (ctx.shape.kind !== 'standard') return null
  const { decomposition, winBlockIndex } = ctx.shape
  if (winBlockIndex === 'pair') return 'waitTanki'
  const block = decomposition.blocks[winBlockIndex]
  if (block === undefined) throw new Error(`화료 몸통 위치가 분해에 없습니다: ${winBlockIndex}`)
  // 커쯔로 완성한 대기는 샤보라 부가 없다.
  if (block.type === 'koutsu') return null
  const position = ctx.winTile - block.first
  if (position === MIDDLE_POSITION) return 'waitKanchan'
  const startNumber = numberOf(block.first)
  if (position === UPPER_POSITION && startNumber === FIRST_NUMBER) return 'waitPenchan'
  if (position === 0 && startNumber === LAST_SHUNTSU_START_NUMBER) return 'waitPenchan'
  return null
}

function handItems(ctx: WinContext): FuItem[] {
  const items: FuItem[] = []
  for (const block of setBlocks(ctx) ?? []) {
    if (block.type === 'koutsu') items.push(koutsuItem(block))
  }
  const pair = pairKind(ctx)
  const pairPoints = pair === null ? 0 : pairFu(pair, ctx)
  if (pairPoints > 0) items.push({ label: 'pairYakuhai', fu: pairPoints })
  const wait = waitLabel(ctx)
  if (wait !== null) items.push({ label: wait, fu: WAIT_FU })
  return items
}

function winMethodItem(ctx: WinContext, yakuIds: readonly YakuId[]): FuItem | null {
  if (!ctx.isTsumo) return isMenzen(ctx) ? { label: 'menzenRon', fu: MENZEN_RON_FU } : null
  // 핑후 쯔모는 쯔모 2부를 붙이지 않고 20부 그대로다.
  return yakuIds.includes('pinfu') ? null : { label: 'tsumo', fu: TSUMO_FU }
}

function sumOf(items: readonly FuItem[]): number {
  return items.reduce((sum, item) => sum + item.fu, 0)
}

/**
 * 부 계산. 치또이는 25부 고정(올림 없음). 국사무쌍 같은 역만은 부가 점수에 쓰이지 않지만
 * 기본·화료 방식 부는 그대로 적는다. 울음 20부형 론은 30부로 올린다.
 */
export function calcFu(ctx: WinContext, yakuIds: readonly YakuId[]): FuResult {
  if (ctx.shape.kind === 'chiitoi') return { total: CHIITOI_FU, items: [{ label: 'chiitoi', fu: CHIITOI_FU }] }
  const items: FuItem[] = [{ label: 'base', fu: BASE_FU }]
  const method = winMethodItem(ctx, yakuIds)
  if (method !== null) items.push(method)
  items.push(...handItems(ctx))
  const raw = sumOf(items)
  if (raw === BASE_FU && !ctx.isTsumo && !isMenzen(ctx)) {
    items.push({ label: 'openPinfuMin', fu: OPEN_PINFU_FU - BASE_FU })
    return { total: OPEN_PINFU_FU, items }
  }
  const total = Math.ceil(raw / FU_UNIT) * FU_UNIT
  if (total > raw) items.push({ label: 'roundUp', fu: total - raw })
  return { total, items }
}
