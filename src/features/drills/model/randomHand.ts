import { COPIES_PER_KIND, countAt, FIRST_HONOR, KIND_COUNT, KINDS_PER_SUIT, toCounts } from '../../../engine/hand/counts'
import type { TileKind } from '../../../engine/tiles/tile'
import type { Notation } from '../content/types'

export type Rng = () => number

export interface CompleteHand {
  blocks: { type: 'shuntsu' | 'koutsu'; kinds: TileKind[] }[]
  pair: TileKind
}

const BLOCKS = 4
const SHUNTSU_STARTS_PER_SUIT = KINDS_PER_SUIT - 2
const SUITS = 3
/** 실제 손처럼 슌쯔가 커쯔보다 훨씬 흔하게. */
const SHUNTSU_RATE = 0.75
const MAX_TRIES = 100
const SUIT_LETTERS = ['m', 'p', 's', 'z'] as const

export function pickIndex(rng: Rng, length: number): number {
  return Math.floor(rng() * length)
}

function randomBlock(rng: Rng): CompleteHand['blocks'][number] {
  if (rng() < SHUNTSU_RATE) {
    const first = pickIndex(rng, SUITS) * KINDS_PER_SUIT + pickIndex(rng, SHUNTSU_STARTS_PER_SUIT)
    return { type: 'shuntsu', kinds: [first, first + 1, first + 2] }
  }
  const kind = pickIndex(rng, KIND_COUNT)
  return { type: 'koutsu', kinds: [kind, kind, kind] }
}

export function handKinds(hand: CompleteHand): TileKind[] {
  return [...hand.blocks.flatMap((block) => block.kinds), hand.pair, hand.pair]
}

export function withinCopies(kinds: readonly TileKind[]): boolean {
  return toCounts(kinds).every((count) => count <= COPIES_PER_KIND)
}

/** 몸통 4개 + 머리 1개로 된 무작위 완성형. 같은 패가 다섯 장이 되면 다시 뽑는다. */
export function randomCompleteHand(rng: Rng): CompleteHand {
  for (let tries = 0; tries < MAX_TRIES; tries++) {
    const hand: CompleteHand = {
      blocks: Array.from({ length: BLOCKS }, () => randomBlock(rng)),
      pair: pickIndex(rng, KIND_COUNT),
    }
    if (withinCopies(handKinds(hand))) return hand
  }
  throw new Error('완성형을 만들지 못했습니다')
}

/** 손에 더 넣을 수 있는(아직 4장이 안 된) 무작위 패. */
export function randomDrawableKind(rng: Rng, kinds: readonly TileKind[]): TileKind {
  const counts = toCounts(kinds)
  const drawable = counts.flatMap((count, kind) => (count < COPIES_PER_KIND ? [kind] : []))
  const kind = drawable[pickIndex(rng, drawable.length)]
  if (kind === undefined) throw new Error('더 넣을 수 있는 패가 없습니다')
  return kind
}

/** kind 목록을 무늬별로 모아 '123m55z' 꼴로. 같은 손이면 늘 같은 표기다. */
export function notationOf(kinds: readonly TileKind[]): Notation {
  const counts = toCounts(kinds)
  return SUIT_LETTERS.map((letter, suit) => {
    const first = suit * KINDS_PER_SUIT
    const size = first >= FIRST_HONOR ? KIND_COUNT - FIRST_HONOR : KINDS_PER_SUIT
    let digits = ''
    for (let offset = 0; offset < size; offset++) digits += String(offset + 1).repeat(countAt(counts, first + offset))
    return digits === '' ? '' : digits + letter
  }).join('')
}
