import type { PlayerView } from '../../../engine/game/view'
import type { RuleSet } from '../../../engine/rules/ruleset'
import { isHonor, isYaochu, suitOf, type Tile, type TileKind } from '../../../engine/tiles/tile'
import { ownMelds } from './handState'

const DRAGONS: readonly TileKind[] = [31, 32, 33]
const HAND_BLOCKS = 4
/** 울고 나서도 이만큼의 요구패·다른 무늬 패는 버려서 정리할 수 있다고 본다. */
const SLACK = 2

/** 울음 하나를 kind 목록과 커쯔 여부로만 본다. 역 전망에는 그것이면 된다. */
export interface MeldShape {
  kinds: TileKind[]
  triplet: boolean
}

export interface AfterCall {
  /** 울고 난 뒤 손에 남는 패. */
  hand: Tile[]
  meld: MeldShape
}

function yakuhaiKinds(view: PlayerView): Set<TileKind> {
  return new Set([...DRAGONS, view.seatWind, view.roundWind])
}

function countKinds(tiles: readonly Tile[]): Map<TileKind, number> {
  const counts = new Map<TileKind, number>()
  for (const tile of tiles) counts.set(tile.kind, (counts.get(tile.kind) ?? 0) + 1)
  return counts
}

function yakuhaiReachable(view: PlayerView, melds: readonly MeldShape[], counts: Map<TileKind, number>): boolean {
  const yakuhai = yakuhaiKinds(view)
  const hasMeld = melds.some((meld) => meld.triplet && meld.kinds.some((kind) => yakuhai.has(kind)))
  return hasMeld || [...yakuhai].some((kind) => (counts.get(kind) ?? 0) >= 2)
}

function tanyaoReachable(rules: RuleSet, melds: readonly MeldShape[], hand: readonly Tile[]): boolean {
  if (!rules.kuitan || melds.some((meld) => meld.kinds.some(isYaochu))) return false
  return hand.filter((tile) => isYaochu(tile.kind)).length <= SLACK
}

function flushReachable(melds: readonly MeldShape[], hand: readonly Tile[]): boolean {
  const meldSuits = new Set(melds.flatMap((meld) => meld.kinds.filter((kind) => !isHonor(kind)).map(suitOf)))
  if (meldSuits.size > 1) return false
  const candidates = meldSuits.size === 1 ? [...meldSuits] : (['m', 'p', 's'] as const)
  return candidates.some((suit) => hand.filter((tile) => !isHonor(tile.kind) && suitOf(tile.kind) !== suit).length <= SLACK)
}

function toitoiReachable(melds: readonly MeldShape[], counts: Map<TileKind, number>): boolean {
  if (!melds.every((meld) => meld.triplet)) return false
  const pairs = [...counts.values()].filter((count) => count >= 2).length
  return pairs >= HAND_BLOCKS - melds.length
}

/**
 * 울고 나서 노려 볼 만한 역이 남는가 — 화면 설명용 어림이지 엔진 판정이 아니다.
 * 운 손에서 초보가 실제로 만드는 역만 본다: 역패(커쯔 울음이 있거나 손에 2장), 쿠이탕(울음에 요구패가 없고
 * 손의 요구패가 SLACK 장 이하), 혼일색·청일색(울음이 한 무늬, 다른 무늬가 SLACK 장 이하), 또이또이(울음이 전부 커쯔이고
 * 손에 쌍이 넉넉함). 일기통관·삼색·찬타 같은 역은 보지 않으므로, 그런 역만 남은 손에도 경고가 나올 수 있다.
 */
export function hasReachableYaku(view: PlayerView, rules: RuleSet, after: AfterCall): boolean {
  const existing: MeldShape[] = ownMelds(view).map((meld) => ({
    kinds: meld.tiles.map((tile) => tile.kind),
    triplet: meld.type !== 'chi',
  }))
  const melds = [...existing, after.meld]
  const counts = countKinds(after.hand)
  return (
    yakuhaiReachable(view, melds, counts) ||
    tanyaoReachable(rules, melds, after.hand) ||
    flushReachable(melds, after.hand) ||
    toitoiReachable(melds, counts)
  )
}
