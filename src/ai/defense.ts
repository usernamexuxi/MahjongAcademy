import type { PlayerView } from '../engine/game/view'
import { doraOf, type TileKind } from '../engine/tiles/tile'
import { dangerAgainst, threateningSeats, tierRank } from './danger'
import { bestDiscardKinds, shantenOf, yakuhaiKinds } from './eval'

/** 위협하는 상대가 있을 때 맞설지 접을지 정하는 기준. */
export interface DefensePolicy {
  /** 이 샹텐 이상이면 손 값과 상관없이 접는다. */
  foldShanten: number
  /** 텐파이가 아닐 때 손 값이 이보다 낮으면 접는다. 0 이면 손 값을 보지 않는다. */
  minPushValue: number
}

const YAKUHAI_PAIR = 2

/** 손 값의 대강: 손·울음의 도라(적도라 포함) 장수 + 역패 머리·커쯔가 있으면 1. */
export function handValue(view: PlayerView): number {
  const doras = view.doraIndicators.map(doraOf)
  const tiles = [...view.hand, ...view.melds[view.seat].flatMap((meld) => meld.tiles)]
  const doraCount = tiles.reduce(
    (sum, tile) => sum + doras.filter((dora) => dora === tile.kind).length + (tile.red ? 1 : 0),
    0,
  )
  const yakuhai = [...yakuhaiKinds(view)].some(
    (kind) => tiles.filter((tile) => tile.kind === kind).length >= YAKUHAI_PAIR,
  )
  return doraCount + (yakuhai ? 1 : 0)
}

export function shouldFold(view: PlayerView, policy: DefensePolicy): boolean {
  if (threateningSeats(view).length === 0) return false
  const shanten = shantenOf(view.hand, view.melds[view.seat].length)
  if (shanten >= policy.foldShanten) return true
  return shanten >= 1 && handValue(view) < policy.minPushValue
}

/** 위협하는 상대 모두에 대한 위험 단계의 합. 작을수록 안전하다. */
function dangerScore(view: PlayerView, kind: TileKind): number {
  return threateningSeats(view).reduce<number>((sum, seat) => sum + tierRank(dangerAgainst(view, seat, kind).tier), 0)
}

function leastDangerous(view: PlayerView, kinds: readonly TileKind[]): TileKind[] {
  const scores = kinds.map((kind) => dangerScore(view, kind))
  const min = Math.min(...scores)
  return kinds.filter((_, index) => scores[index] === min)
}

/** 접기: 가장 안전한 패들 중 효율이 가장 좋은 것. */
export function foldKinds(view: PlayerView, kinds: readonly TileKind[]): TileKind[] {
  return bestDiscardKinds(view, leastDangerous(view, kinds))
}

/** 맞서기: 샹텐을 지키는 패들 중 가장 안전한 것, 그중 유효패가 가장 많은 것. */
export function pushKinds(view: PlayerView, kinds: readonly TileKind[]): TileKind[] {
  if (threateningSeats(view).length === 0) return bestDiscardKinds(view, kinds)
  const meldCount = view.melds[view.seat].length
  const shantens = kinds.map((kind) => {
    const index = view.hand.findIndex((tile) => tile.kind === kind)
    return shantenOf([...view.hand.slice(0, index), ...view.hand.slice(index + 1)], meldCount)
  })
  const min = Math.min(...shantens)
  const keeping = kinds.filter((_, index) => shantens[index] === min)
  return bestDiscardKinds(view, leastDangerous(view, keeping))
}
