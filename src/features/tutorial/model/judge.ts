import { toCounts } from '../../../engine/hand/counts'
import { blockOf, decomposeStandard, type Block, type Decomposition } from '../../../engine/hand/decompose'
import { waits } from '../../../engine/hand/waits'
import { parseKinds } from '../../../engine/tiles/notation'
import type { TileKind } from '../../../engine/tiles/tile'
import type { Notation, SetClaim, WinSource, WinType } from '../content/types'

// 튜토리얼 문제의 정답은 전부 여기서 엔진으로 구한다. 콘텐츠의 주장은 시험에서 이 결과와 대조할 뿐이다.

export function setClaimOf(kinds: readonly TileKind[]): SetClaim {
  return blockOf(kinds)?.type ?? 'none'
}

/** 손에서 고를 수 있는 서로 다른 몸통. 같은 패로 된 묶음은 한 번만 센다. */
export function setsInHand(hand: Notation): Block[] {
  const kinds = parseKinds(hand)
  const found = new Map<string, Block>()
  for (let a = 0; a < kinds.length; a++) {
    for (let b = a + 1; b < kinds.length; b++) {
      for (let c = b + 1; c < kinds.length; c++) addBlock(found, [kinds[a], kinds[b], kinds[c]])
    }
  }
  return [...found.values()].sort((x, y) => x.first - y.first)
}

function addBlock(found: Map<string, Block>, picked: readonly (TileKind | undefined)[]): void {
  const kinds = picked.filter((kind): kind is TileKind => kind !== undefined)
  const block = blockOf(kinds)
  if (block !== null) found.set(`${block.type}:${block.first}`, block)
}

export function blockKinds(block: Block): TileKind[] {
  return block.type === 'koutsu' ? [block.first, block.first, block.first] : [block.first, block.first + 1, block.first + 2]
}

/** 머리 1 + 몸통으로 나눈 첫 모양. 완성이 아니면 null. */
export function completeDecomposition(hand: Notation): Decomposition | null {
  return decomposeStandard(toCounts(parseKinds(hand)))[0] ?? null
}

/** 울음 없는 13장의 대기패, kind 오름차순. */
export function waitsOf(hand: Notation): TileKind[] {
  return waits(toCounts(parseKinds(hand)), 0)
}

export function winTypeOf(source: WinSource): WinType {
  return source === 'draw' ? 'tsumo' : 'ron'
}

export function sameKindSet(picked: readonly TileKind[], expected: readonly TileKind[]): boolean {
  const sorted = [...new Set(picked)].sort((a, b) => a - b)
  return sorted.length === expected.length && sorted.every((kind, i) => kind === expected[i])
}

/** 한 장짜리 표기의 kind. 콘텐츠가 잘못 적혔으면 화면에서 지어내지 않고 예외를 던진다. */
export function onlyKind(notation: Notation): TileKind {
  const parsed = parseKinds(notation)
  const kind = parsed[0]
  if (parsed.length !== 1 || kind === undefined) throw new Error(`한 장이어야 하는 패 표기입니다: ${notation}`)
  return kind
}
