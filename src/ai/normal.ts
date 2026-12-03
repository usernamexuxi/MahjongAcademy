import type { RoundAction } from '../engine/game/types'
import type { PlayerView } from '../engine/game/view'
import type { Tile, TileKind } from '../engine/tiles/tile'
import { bestDiscardKinds, hasYakuhaiMeld, riichiOpponents, safestKinds, shantenOf, yakuhaiKinds } from './eval'

export type Discard = Extract<RoundAction, { type: 'discard' }>

/** 이 샹텐 이상이면 리치에 맞서지 않고 현물로 오리한다. 1샹텐까지는 화료를 노리는 편이 낫다. */
const FOLD_SHANTEN = 2

export function pick<T>(items: readonly T[], rng: () => number): T {
  const item = items[Math.floor(rng() * items.length)]
  if (item === undefined) throw new Error('고를 후보가 없습니다')
  return item
}

function withoutIds(tiles: readonly Tile[], ids: readonly number[]): Tile[] {
  return tiles.filter((tile) => !ids.includes(tile.id))
}

/** 울어서 손에서 빠지는 패를 뺀 뒤 샹텐이 지금보다 줄어드는가(울음은 몸통 하나를 얻는 대신 손이 고정된다). */
export function callImproves(view: PlayerView, usedIds: readonly number[]): boolean {
  const meldCount = view.melds[view.seat].length
  const after = shantenOf(withoutIds(view.hand, usedIds), meldCount + 1)
  return after < shantenOf(view.hand, meldCount)
}

type Pon = Extract<RoundAction, { type: 'pon' }>

/** 빨간 5를 손에 남기는 퐁을 먼저 본다(손에 있으면 나중에 버릴지 다시 고를 수 있다). 점수는 어느 쪽이든 같다. */
export function preferredPon(view: PlayerView): Pon | undefined {
  const pons = view.legal.filter((action): action is Pon => action.type === 'pon')
  const usesRed = (pon: Pon) => view.hand.some((tile) => tile.red && pon.tileIds.includes(tile.id))
  return pons.find((pon) => !usesRed(pon)) ?? pons[0]
}

function ponAction(view: PlayerView, calledKind: TileKind): RoundAction | undefined {
  const pon = preferredPon(view)
  if (pon === undefined) return undefined
  // 역패 퐁이거나 이미 역패를 울어 역이 확정된 손이 아니면, 울어서 역 없는 손이 될 수 있다.
  if (!yakuhaiKinds(view).has(calledKind) && !hasYakuhaiMeld(view)) return undefined
  return callImproves(view, pon.tileIds) ? pon : undefined
}

function chiAction(view: PlayerView): RoundAction | undefined {
  if (!hasYakuhaiMeld(view)) return undefined
  return view.legal.find((action) => action.type === 'chi' && callImproves(view, action.tileIds))
}

/** 남의 타패·깡에 대한 응답. 론 > 역이 확정되는 퐁·치 > 넘김. 대명깡은 하지 않는다. */
export function decideResponse(view: PlayerView, allowChi = true): RoundAction {
  const pass = view.legal.find((action) => action.type === 'pass')
  if (pass === undefined) throw new Error('응답 단계인데 넘김 선택지가 없습니다')
  const target = view.callTarget
  if (target === null) return pass
  return ponAction(view, target.tile.kind) ?? (allowChi ? chiAction(view) : undefined) ?? pass
}

/** 샹텐을 늘리지 않는 안깡·가깡만 한다(깡으로 손이 나빠지면 영상패 한 장으로 메우기 어렵다). */
export function kanAction(view: PlayerView): RoundAction | undefined {
  const meldCount = view.melds[view.seat].length
  const current = shantenOf(view.hand, meldCount)
  return view.legal.find((action) => {
    if (action.type === 'ankan') {
      const rest = view.hand.filter((tile) => tile.kind !== action.kind)
      return shantenOf(rest, meldCount + 1) <= current
    }
    if (action.type !== 'kakan') return false
    const tile = view.hand.find((candidate) => candidate.kind === action.kind)
    return tile !== undefined && shantenOf(withoutIds(view.hand, [tile.id]), meldCount) <= current
  })
}

export function candidateKinds(view: PlayerView, discards: readonly Discard[]): TileKind[] {
  const ids = new Set(discards.map((action) => action.tileId))
  const kinds = new Set(view.hand.filter((tile) => ids.has(tile.id)).map((tile) => tile.kind))
  return [...kinds]
}

/** 같은 kind 면 적도라가 아닌 패를 버린다(적도라는 손에 남겨야 점수가 오른다). */
export function tileToDiscard(view: PlayerView, discards: readonly Discard[], kind: TileKind): Tile {
  const ids = new Set(discards.map((action) => action.tileId))
  const tiles = view.hand.filter((tile) => tile.kind === kind && ids.has(tile.id))
  const tile = tiles.find((candidate) => !candidate.red) ?? tiles[0]
  if (tile === undefined) throw new Error(`버릴 수 있는 ${kind} 가 손에 없습니다`)
  return tile
}

function decideDiscard(view: PlayerView, rng: () => number): RoundAction {
  const discards = view.legal.filter((action): action is Discard => action.type === 'discard')
  const plain = discards.filter((action) => !action.riichi)
  let kinds = candidateKinds(view, plain)
  if (riichiOpponents(view).length > 0 && shantenOf(view.hand, view.melds[view.seat].length) >= FOLD_SHANTEN) {
    const safe = safestKinds(view, kinds)
    if (safe.length > 0) kinds = safe
  }
  const tile = tileToDiscard(view, plain, pick(bestDiscardKinds(view, kinds), rng))
  // 텐파이로 가는 타패에 리치 선택지가 있으면(멘젠·1000점 이상·패산 4장 이상) 언제나 리치한다.
  const riichi = discards.find((action) => action.riichi && action.tileId === tile.id)
  const plainAction = plain.find((action) => action.tileId === tile.id)
  if (plainAction === undefined) throw new Error('고른 패의 타패 선택지가 없습니다')
  return riichi ?? plainAction
}

/** 자기 차례. 리치 중이면 쯔모기리, 아니면 깡 → 타패. 구종구패 유국은 선언하지 않는다. */
function decideOwnTurn(view: PlayerView, rng: () => number): RoundAction {
  if (view.riichi[view.seat] !== 'none') {
    const discard = view.legal.find((action) => action.type === 'discard')
    if (discard === undefined) throw new Error('리치 중인데 타패 선택지가 없습니다')
    return discard
  }
  return kanAction(view) ?? decideDiscard(view, rng)
}

/**
 * 보통 강도 AI. 화료할 수 있으면 하고, 응답 단계면 역이 확정되는 울음만, 자기 차례면
 * 샹텐 → 유효패 순으로 효율을 따르되 2샹텐 이상에서 리치를 받으면 현물로 오리한다.
 * 언제나 view.legal 의 원소를 그대로 돌려준다. 동점 후보는 rng(시드 고정)로 고른다.
 */
export function decideNormal(view: PlayerView, rng: () => number): RoundAction {
  const win = view.legal.find((action) => action.type === 'tsumo' || action.type === 'ron')
  if (win !== undefined) return win
  if (view.legal.some((action) => action.type === 'pass')) return decideResponse(view)
  return decideOwnTurn(view, rng)
}
