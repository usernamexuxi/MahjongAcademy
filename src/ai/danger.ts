import type { Seat } from '../engine/game/types'
import type { PlayerView } from '../engine/game/view'
import { toCounts, type Counts } from '../engine/hand/counts'
import { doraOf, isHonor, numberOf, suitOf, type TileKind } from '../engine/tiles/tile'
import { visibleCounts } from './eval'

/** 안전 · 조금 위험 · 위험 · 매우 위험. */
export type DangerTier = 'safe' | 'low' | 'mid' | 'high'

export type DangerReason =
  | 'genbutsu'
  | 'passedAfterRiichi'
  | 'honorThreeSeen'
  | 'honorTwoSeen'
  | 'honorFresh'
  | 'suji'
  | 'halfSuji'
  | 'kabe'
  | 'terminal'
  | 'nearTerminal'
  | 'middle'
  | 'dora'

/** 한 상대(seat)에게 이 패를 버렸을 때의 위험도와 근거. 근거는 주된 것이 먼저다. */
export interface Danger {
  seat: Seat
  tier: DangerTier
  reasons: DangerReason[]
}

const SEATS: readonly Seat[] = [0, 1, 2, 3]
const TIERS: readonly DangerTier[] = ['safe', 'low', 'mid', 'high']
const COPIES = 4
/** 울음이 이만큼이면 텐파이일 가능성이 높아 리치처럼 경계한다. */
const THREAT_MELDS = 3
/** 스지는 3 차이(1-4-7, 2-5-8, 3-6-9)다. 양면 대기가 이 두 패를 함께 기다린다. */
const SUJI_GAP = 3

export function tierRank(tier: DangerTier): number {
  return TIERS.indexOf(tier)
}

/** 리치했거나 울음이 셋 이상인 상대. */
export function threateningSeats(view: PlayerView): Seat[] {
  return SEATS.filter(
    (seat) => seat !== view.seat && (view.riichi[seat] !== 'none' || view.melds[seat].length >= THREAT_MELDS),
  )
}

/** 그 상대가 리치를 선언한 타패의 순서. 리치하지 않았으면 null. */
function riichiOrder(view: PlayerView, seat: Seat): number | null {
  return view.ponds[seat].find((entry) => entry.riichi)?.order ?? null
}

function genbutsuReason(view: PlayerView, seat: Seat, kind: TileKind): DangerReason | null {
  if (view.ponds[seat].some((entry) => entry.tile.kind === kind)) return 'genbutsu'
  const declared = riichiOrder(view, seat)
  if (declared === null) return null
  // 리치하면 론할 수 있는 패를 넘길 수 없다(넘기면 그 국 내내 후리텐). 리치 뒤 나온 패는 그래서 안전하다.
  const passed = SEATS.some((other) =>
    view.ponds[other].some((entry) => entry.tile.kind === kind && entry.order > declared),
  )
  return passed ? 'passedAfterRiichi' : null
}

/** 내 손을 더한, 내가 볼 수 있는 장수. */
function seenCounts(view: PlayerView): Counts {
  const seen = visibleCounts(view)
  const own = toCounts(view.hand.map((tile) => tile.kind))
  return seen.map((count, kind) => count + (own[kind] ?? 0))
}

interface BaseDanger {
  tier: DangerTier
  reason: DangerReason
}

function honorDanger(seen: number): BaseDanger {
  if (seen >= 3) return { tier: 'safe', reason: 'honorThreeSeen' }
  if (seen === 2) return { tier: 'low', reason: 'honorTwoSeen' }
  return { tier: 'mid', reason: 'honorFresh' }
}

function sujiReason(discarded: ReadonlySet<TileKind>, kind: TileKind): DangerReason | null {
  const n = numberOf(kind)
  const needsBelow = n - SUJI_GAP >= 1
  const needsAbove = n + SUJI_GAP <= 9
  const below = needsBelow && discarded.has(kind - SUJI_GAP)
  const above = needsAbove && discarded.has(kind + SUJI_GAP)
  if ((below || !needsBelow) && (above || !needsAbove)) return 'suji'
  return below || above ? 'halfSuji' : null
}

/** 이 패를 기다리는 양면 모양(n+1·n+2 / n−2·n−1)이 모두 넉 장 다 보인 패 때문에 불가능하다. */
function isKabe(seen: Counts, kind: TileKind): boolean {
  const n = numberOf(kind)
  const shapes: TileKind[][] = []
  if (n + 2 <= 9) shapes.push([kind + 1, kind + 2])
  if (n - 2 >= 1) shapes.push([kind - 2, kind - 1])
  return shapes.every((shape) => shape.some((neighbour) => (seen[neighbour] ?? 0) >= COPIES))
}

function positionDanger(kind: TileKind): BaseDanger {
  const n = numberOf(kind)
  if (n === 1 || n === 9) return { tier: 'low', reason: 'terminal' }
  if (n === 2 || n === 8) return { tier: 'mid', reason: 'nearTerminal' }
  return { tier: 'high', reason: 'middle' }
}

function suitedDanger(view: PlayerView, seat: Seat, kind: TileKind, seen: Counts): BaseDanger {
  const discarded = new Set(view.ponds[seat].map((entry) => entry.tile.kind))
  const suji = sujiReason(discarded, kind)
  if (suji === 'suji') return { tier: 'low', reason: suji }
  if (isKabe(seen, kind)) return { tier: 'low', reason: 'kabe' }
  if (suji === 'halfSuji') return { tier: 'mid', reason: suji }
  return positionDanger(kind)
}

function nearDora(view: PlayerView, kind: TileKind): boolean {
  return view.doraIndicators.map(doraOf).some((dora) => {
    if (dora === kind) return true
    return !isHonor(kind) && suitOf(dora) === suitOf(kind) && Math.abs(dora - kind) === 1
  })
}

/**
 * 공개 정보만으로 본, 내가 kind 를 버렸을 때 seat 에게 론당할 위험. 현물 → 자패 장수 → 스지·벽 →
 * 수패 위치 순으로 보고, 안전이 아니면 도라와 그 옆 패는 한 단계 올린다(맞으면 점수가 커서).
 */
export function dangerAgainst(view: PlayerView, seat: Seat, kind: TileKind): Danger {
  const genbutsu = genbutsuReason(view, seat, kind)
  if (genbutsu !== null) return { seat, tier: 'safe', reasons: [genbutsu] }
  const seen = seenCounts(view)
  const base = isHonor(kind) ? honorDanger(seen[kind] ?? 0) : suitedDanger(view, seat, kind, seen)
  if (base.tier === 'safe' || !nearDora(view, kind)) return { seat, tier: base.tier, reasons: [base.reason] }
  const raised = TIERS[Math.min(tierRank(base.tier) + 1, TIERS.length - 1)] ?? 'high'
  return { seat, tier: raised, reasons: [base.reason, 'dora'] }
}

/** 위협하는 상대 모두 중 가장 위험한 쪽 기준. 위협하는 상대가 없으면 null. */
export function dangerOf(view: PlayerView, kind: TileKind): Danger | null {
  let worst: Danger | null = null
  for (const seat of threateningSeats(view)) {
    const danger = dangerAgainst(view, seat, kind)
    if (worst === null || tierRank(danger.tier) > tierRank(worst.tier)) worst = danger
  }
  return worst
}
