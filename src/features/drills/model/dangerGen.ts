import { COPIES_PER_KIND, FIRST_HONOR, KIND_COUNT, KINDS_PER_SUIT } from '../../../engine/hand/counts'
import { createRng, shuffle } from '../../../engine/tiles/rng'
import type { TileKind } from '../../../engine/tiles/tile'
import type { DangerProblem, Notation } from '../content/types'
import { analyzeDanger, dangerScene } from './dangerDrill'
import { notationOf, pickIndex, type Rng } from './randomHand'

const HAND_SIZE = 14
/** 리치는 대개 6~11순째에 나온다. */
const MIN_POND = 6
const POND_SPREAD = 6
/** 리치 선언 뒤 리치한 사람이 쯔모기리한 장수(0~2). */
const AFTER_RIICHI_SPREAD = 3
/** 리치 뒤 다른 사람이 버린 장수(0~3). */
const PASSED_SPREAD = 4
const MAX_TRIES = 200
const SUIT_LETTERS = ['m', 'p', 's', 'z'] as const

/** 순서를 지킨 표기('1m9p1z'). 버림패는 차례가 뜻이 있어서 무늬별로 모으지 않는다. */
function orderedNotation(kinds: readonly TileKind[]): Notation {
  return kinds
    .map((kind) => {
      const suit = Math.min(Math.floor(kind / KINDS_PER_SUIT), SUIT_LETTERS.length - 1)
      const first = kind >= FIRST_HONOR ? FIRST_HONOR : suit * KINDS_PER_SUIT
      return `${kind - first + 1}${SUIT_LETTERS[suit]}`
    })
    .join('')
}

function fullWall(): TileKind[] {
  return Array.from({ length: KIND_COUNT * COPIES_PER_KIND }, (_, index) => Math.floor(index / COPIES_PER_KIND))
}

function randomProblem(rng: Rng, id: string): DangerProblem {
  const wall = shuffle(fullWall(), rng)
  const pondSize = MIN_POND + pickIndex(rng, POND_SPREAD)
  const passedSize = pickIndex(rng, PASSED_SPREAD)
  const hand = wall.slice(0, HAND_SIZE)
  const pond = wall.slice(HAND_SIZE, HAND_SIZE + pondSize)
  const passed = wall.slice(HAND_SIZE + pondSize, HAND_SIZE + pondSize + passedSize)
  const dora = wall[HAND_SIZE + pondSize + passedSize]
  if (dora === undefined) throw new Error('패산이 모자랍니다')
  return {
    id,
    hand: notationOf(hand),
    riichiPond: orderedNotation(pond),
    riichiAt: pondSize - 1 - pickIndex(rng, AFTER_RIICHI_SPREAD),
    passed: orderedNotation(passed),
    doraIndicator: orderedNotation([dora]),
  }
}

/** 무엇을 버려도 같은 단계면 고를 거리가 없다. */
function isMeaningful(problem: DangerProblem): boolean {
  const { safest, options } = analyzeDanger(dangerScene(problem))
  return safest.length < options.length
}

/** 시드 하나로 늘 같은 문제가 나온다. 시드는 화면 쪽에서 정한다(모델은 Math.random 을 쓰지 않는다). */
export function generateDangerProblem(seed: number): DangerProblem {
  const rng = createRng(seed)
  for (let tries = 0; tries < MAX_TRIES; tries++) {
    const problem = randomProblem(rng, `random-${seed}`)
    if (isMeaningful(problem)) return problem
  }
  throw new Error(`문제를 만들지 못했습니다: 시드 ${seed}`)
}
