export type TileKind = number

export interface Tile {
  id: number
  kind: TileKind
  red: boolean
}

export type Suit = 'm' | 'p' | 's' | 'z'

const KINDS_PER_SUIT = 9
const FIRST_HONOR = 27
const FIRST_DRAGON = 31
const LAST_KIND = 33
const SUITS: readonly Suit[] = ['m', 'p', 's']

export function suitOf(kind: TileKind): Suit {
  return SUITS[Math.floor(kind / KINDS_PER_SUIT)] ?? 'z'
}

export function numberOf(kind: TileKind): number {
  return isHonor(kind) ? kind - FIRST_HONOR + 1 : (kind % KINDS_PER_SUIT) + 1
}

export function isHonor(kind: TileKind): boolean {
  return kind >= FIRST_HONOR
}

export function isTerminal(kind: TileKind): boolean {
  if (isHonor(kind)) return false
  const n = numberOf(kind)
  return n === 1 || n === 9
}

export function isYaochu(kind: TileKind): boolean {
  return isHonor(kind) || isTerminal(kind)
}

/** 도라 표시패가 가리키는 실제 도라. 수패는 9→1, 풍패는 북→동, 삼원패는 중→백으로 순환한다. */
export function doraOf(indicator: TileKind): TileKind {
  if (indicator < FIRST_HONOR) {
    const base = indicator - (indicator % KINDS_PER_SUIT)
    return base + ((indicator - base + 1) % KINDS_PER_SUIT)
  }
  if (indicator < FIRST_DRAGON) {
    return FIRST_HONOR + ((indicator - FIRST_HONOR + 1) % 4)
  }
  return indicator === LAST_KIND ? FIRST_DRAGON : indicator + 1
}
