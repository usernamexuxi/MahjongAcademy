import type { Tile, TileKind } from './tile'

const SUIT_BASE: Readonly<Record<string, number>> = { m: 0, p: 9, s: 18, z: 27 }
const COPIES_PER_KIND = 4
const RED_COPY_INDEX = 0

interface ParsedToken {
  kind: TileKind
  red: boolean
}

function parseTokens(notation: string): ParsedToken[] {
  const tokens: ParsedToken[] = []
  let pendingDigits: string[] = []
  for (const ch of notation) {
    if (ch >= '0' && ch <= '9') {
      pendingDigits.push(ch)
      continue
    }
    const base = SUIT_BASE[ch]
    if (base === undefined) {
      throw new Error(`패 표기에 알 수 없는 문자가 있습니다: '${ch}' (${notation})`)
    }
    if (pendingDigits.length === 0) {
      throw new Error(`수 없이 무늬 문자만 있습니다: '${ch}' (${notation})`)
    }
    for (const digit of pendingDigits) {
      tokens.push(tokenOf(digit, ch, base, notation))
    }
    pendingDigits = []
  }
  if (pendingDigits.length > 0) {
    throw new Error(`무늬 문자 없이 끝나는 숫자가 있습니다: ${notation}`)
  }
  return tokens
}

function tokenOf(digit: string, suit: string, base: number, notation: string): ParsedToken {
  const isHonorSuit = suit === 'z'
  if (digit === '0') {
    if (isHonorSuit) throw new Error(`자패에는 0을 쓸 수 없습니다: ${notation}`)
    return { kind: base + 4, red: true }
  }
  const n = Number(digit)
  const max = isHonorSuit ? 7 : 9
  if (n > max) {
    throw new Error(`${suit} 무늬에 ${digit}은(는) 없습니다: ${notation}`)
  }
  return { kind: base + n - 1, red: false }
}

/** `0`은 빨간 5이며 kind는 5와 같다. */
export function parseKinds(notation: string): TileKind[] {
  return parseTokens(notation).map((token) => token.kind)
}

/** 빨간 5는 kind*4(빨간 복사본)을, 일반 패는 나머지 복사본을 앞에서부터 받는다. */
export function parseTiles(notation: string): Tile[] {
  const used = new Set<number>()
  return parseTokens(notation).map(({ kind, red }) => {
    const id = pickId(kind, red, used, notation)
    used.add(id)
    return { id, kind, red }
  })
}

function pickId(kind: TileKind, red: boolean, used: Set<number>, notation: string): number {
  // 빨간 복사본(copy 0)은 일반 5의 마지막 선택지다: 빨간 5를 끄는 규칙에서는 일반 5가 4장일 수 있고,
  // 어느 규칙인지는 여기서 알 수 없어 검증은 규칙을 아는 쪽에 맡긴다.
  const order = red ? [RED_COPY_INDEX] : plainCopyOrder(kind)
  for (const copy of order) {
    const id = kind * COPIES_PER_KIND + copy
    if (!used.has(id)) return id
  }
  throw new Error(`같은 패를 ${COPIES_PER_KIND}장보다 많이 썼거나 빨간 5가 중복됩니다: ${notation}`)
}

function plainCopyOrder(kind: TileKind): number[] {
  const copies = [1, 2, 3]
  return isRedCapable(kind) ? [...copies, RED_COPY_INDEX] : [RED_COPY_INDEX, ...copies]
}

function isRedCapable(kind: TileKind): boolean {
  return kind === 4 || kind === 13 || kind === 22
}
