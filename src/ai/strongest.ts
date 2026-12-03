import type { RoundAction, Seat } from '../engine/game/types'
import type { PlayerView } from '../engine/game/view'
import { isYaochu, type Tile } from '../engine/tiles/tile'
import { handValue, type DefensePolicy } from './defense'
import { ukeireAfter, yakuhaiKinds } from './eval'
import { decideWithJudgement, STRONG_DEFENSE, type StrongJudgement } from './strong'

const SEATS: readonly Seat[] = [0, 1, 2, 3]
const EAST = 27
const SOUTH = 28
/** 마지막 바람의 국들. 동풍전·1국은 동장, 반장전은 남장이 끝이다. */
const LAST_WIND: Record<PlayerView['matchLength'], number> = { single: EAST, east: EAST, south: SOUTH }
/** 1위가 이만큼 앞서면 방총 한 번에 뒤집히지 않게 지키는 쪽으로 돈다(만관 직격이 8000). */
const PROTECT_LEAD = 8000
/** 텐파이 대기패가 이 장수 이하면 나쁜 대기로 본다(양면은 보통 6~8장 남는다). */
export const BAD_WAIT_TILES = 4
const TRIPLET = 3

/** 지킬 때: 텐파이가 아니면 위협하는 상대가 있을 때 접는다. */
const PROTECT_DEFENSE: DefensePolicy = { foldShanten: 1, minPushValue: Number.POSITIVE_INFINITY }
/** 쫓을 때: 3샹텐 이상에서만 접고 손 값은 보지 않는다. */
const CHASE_DEFENSE: DefensePolicy = { foldShanten: 3, minPushValue: 0 }

export interface Situation {
  /** 대국의 마지막 바람(남은 국이 적다). */
  late: boolean
  rank: 1 | 2 | 3 | 4
  /** 1위면 2위와의 차이, 아니면 0. */
  lead: number
}

export function situationOf(view: PlayerView): Situation {
  const mine = view.scores[view.seat]
  const others = SEATS.filter((seat) => seat !== view.seat).map((seat) => view.scores[seat])
  const above = others.filter((score) => score > mine).length
  const rank = (above + 1) as Situation['rank']
  const lead = above === 0 ? mine - Math.max(...others) : 0
  return { late: view.roundWind >= LAST_WIND[view.matchLength], rank, lead }
}

function defenseFor(situation: Situation): DefensePolicy {
  if (!situation.late) return STRONG_DEFENSE
  if (situation.rank === 1 && situation.lead >= PROTECT_LEAD) return PROTECT_DEFENSE
  return situation.rank >= 3 ? CHASE_DEFENSE : STRONG_DEFENSE
}

/** 리치 없이도 론할 수 있는 역(멘젠 탕야오·역패 안커)이 tile 을 버린 손에 있다. */
export function hasYakuWithoutRiichi(view: PlayerView, tile: Tile): boolean {
  const rest = view.hand.filter((candidate) => candidate.id !== tile.id)
  if (rest.every((candidate) => !isYaochu(candidate.kind))) return true
  return [...yakuhaiKinds(view)].some((kind) => rest.filter((candidate) => candidate.kind === kind).length >= TRIPLET)
}

/** 나쁜 대기에 역이 이미 있으면 다마로 둔다. 다만 마지막 바람에서 3·4위면 점수가 필요해 리치한다. */
function shouldRiichi(view: PlayerView, tile: Tile, situation: Situation): boolean {
  if (situation.late && situation.rank >= 3) return true
  return ukeireAfter(view, tile.kind) > BAD_WAIT_TILES || !hasYakuWithoutRiichi(view, tile)
}

export function judgementFor(view: PlayerView): StrongJudgement {
  const situation = situationOf(view)
  return {
    defense: defenseFor(situation),
    // 값 없는 치는 손만 좁힌다. 마지막 바람에서 뒤처져 빨리 화료해야 할 때만 한다.
    allowChi: handValue(view) >= 1 || (situation.late && situation.rank >= 3),
    riichi: (current, tile) => shouldRiichi(current, tile, situation),
  }
}

/**
 * 최강 AI. 강한 AI 에 점수 상황을 더한다: 마지막 바람에서 크게 앞선 1위는 텐파이가 아니면 접고,
 * 3·4위는 더 맞서며, 값 없는 치를 하지 않고, 역이 있는 나쁜 대기는 리치하지 않는다.
 */
export function decideStrongest(view: PlayerView, rng: () => number): RoundAction {
  return decideWithJudgement(view, rng, judgementFor(view))
}
