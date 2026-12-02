import type { Meld } from '../game/types'
import { toCounts, type Counts } from '../hand/counts'
import type { RuleSet } from '../rules/ruleset'
import type { Tile, TileKind } from '../tiles/tile'
import type { WinContext, WinShape } from '../yaku/context'
import { detectYaku } from '../yaku/registry'
import type { DetectedYaku, YakuId } from '../yaku/types'
import { countDora, type DoraCount } from './dora'
import { calcFu, type FuItem } from './fu'
import { enumerateShapes } from './interpretations'
import { basePoints, YAKUMAN_BASE, type LimitName } from './points'

export interface WinInput {
  /** 화료패를 포함한 닫힌 손. */
  closedTiles: Tile[]
  melds: Meld[]
  winTile: Tile
  doraIndicators: TileKind[]
  uraIndicators: TileKind[]
  situation: Omit<WinContext, 'shape' | 'closedCounts' | 'melds' | 'winTile' | 'rules'>
  rules: RuleSet
}

export interface ScoreResult {
  yaku: { id: YakuId; han: number }[]
  /** 역만이면 도라는 점수에 쓰이지 않으므로 0 으로 둔다. */
  dora: number
  uraDora: number
  redDora: number
  /** 역(도라 포함) 판의 합. 역만이면 0 이고 yakumanCount 가 점수를 정한다. */
  han: number
  fu: number
  fuItems: FuItem[]
  limit: LimitName | null
  yakumanCount: number
  base: number
}

interface ShapeScoring {
  input: WinInput
  closedCounts: Counts
  dora: DoraCount
}

function contextFor(scoring: ShapeScoring, shape: WinShape): WinContext {
  const { input, closedCounts } = scoring
  return { ...input.situation, shape, closedCounts, melds: input.melds, winTile: input.winTile.kind, rules: input.rules }
}

function yakumanResult(found: DetectedYaku[], rules: RuleSet): Pick<ScoreResult, 'limit' | 'yakumanCount' | 'base'> {
  const total = found.reduce((sum, yaku) => sum + yaku.yakuman, 0)
  const yakumanCount = rules.multipleYakuman ? total : 1
  return { limit: 'yakuman', yakumanCount, base: YAKUMAN_BASE * yakumanCount }
}

function scoreShape(scoring: ShapeScoring, shape: WinShape): ScoreResult | null {
  const ctx = contextFor(scoring, shape)
  const found = detectYaku(ctx)
  // 도라는 역이 아니다. 역이 하나도 없으면 도라가 있어도 화료할 수 없다.
  if (found.length === 0) return null
  const fu = calcFu(
    ctx,
    found.map((yaku) => yaku.id),
  )
  const yaku = found.map(({ id, han }) => ({ id, han }))
  const common = { yaku, fu: fu.total, fuItems: fu.items }
  if (found.some((entry) => entry.yakuman > 0)) {
    return { ...common, dora: 0, uraDora: 0, redDora: 0, han: 0, ...yakumanResult(found, ctx.rules) }
  }
  const { dora, uraDora, redDora } = scoring.dora
  const han = yaku.reduce((sum, entry) => sum + entry.han, 0) + dora + uraDora + redDora
  const points = basePoints(han, fu.total, ctx.rules)
  const yakumanCount = points.limit === 'yakuman' ? 1 : 0
  return { ...common, dora, uraDora, redDora, han, limit: points.limit, yakumanCount, base: points.base }
}

/** 기본점이 크면 낫고, 같으면 판, 그다음 부가 큰 쪽이 낫다. */
function isBetter(candidate: ScoreResult, best: ScoreResult | null): boolean {
  if (best === null) return true
  if (candidate.base !== best.base) return candidate.base > best.base
  if (candidate.han !== best.han) return candidate.han > best.han
  return candidate.fu > best.fu
}

/**
 * 화료형의 모든 해석(분해 × 화료패 자리, 치또이, 국사무쌍) 가운데 점수가 가장 높은 것.
 * 어느 해석에도 역(도라 제외)이 없으면 null 이다.
 */
export function evaluateWin(input: WinInput): ScoreResult | null {
  const closedCounts = toCounts(input.closedTiles.map((tile) => tile.kind))
  const dora = countDora({ ...input, riichi: input.situation.riichi !== 'none' })
  const scoring: ShapeScoring = { input, closedCounts, dora }
  let best: ScoreResult | null = null
  for (const shape of enumerateShapes(closedCounts, input.winTile.kind, input.melds.length)) {
    const result = scoreShape(scoring, shape)
    if (result !== null && isBetter(result, best)) best = result
  }
  return best
}
