import { createRng } from '../../../engine/tiles/rng'
import type { TileKind } from '../../../engine/tiles/tile'
import type { SceneMeld, ScoringProblem, WinScene, Wind } from '../content/types'
import { handKinds, notationOf, pickIndex, randomCompleteHand, randomDrawableKind, type CompleteHand, type Rng } from './randomHand'
import { sceneScore } from './winScene'

const MAX_TRIES = 300
const SEAT_WINDS: readonly Wind[] = ['east', 'south', 'west', 'north']
const ROUND_WINDS: readonly Wind[] = ['east', 'south']
const OPEN_RATE = 0.3
const RIICHI_RATE = 0.5
const TSUMO_RATE = 0.5
const MAX_OPEN_BLOCKS = 2

function pick<T>(rng: Rng, items: readonly T[]): T {
  const item = items[pickIndex(rng, items.length)]
  if (item === undefined) throw new Error('빈 목록에서 고를 수 없습니다')
  return item
}

function openMelds(rng: Rng, hand: CompleteHand): { melds: SceneMeld[]; closed: TileKind[] } {
  const openCount = rng() < OPEN_RATE ? 1 + pickIndex(rng, MAX_OPEN_BLOCKS) : 0
  const opened = hand.blocks.slice(0, openCount)
  const melds = opened.map((block): SceneMeld => ({ type: block.type === 'shuntsu' ? 'chi' : 'pon', tiles: notationOf(block.kinds) }))
  const closed = [...hand.blocks.slice(openCount).flatMap((block) => block.kinds), hand.pair, hand.pair]
  return { melds, closed }
}

function randomScene(rng: Rng): WinScene {
  const hand = randomCompleteHand(rng)
  const { melds, closed } = openMelds(rng, hand)
  const winAt = pickIndex(rng, closed.length)
  const win = closed[winAt]
  if (win === undefined) throw new Error('화료패를 고르지 못했습니다')
  const rest = closed.filter((_, index) => index !== winAt)
  return {
    hand: notationOf(rest),
    win: notationOf([win]),
    melds,
    tsumo: rng() < TSUMO_RATE,
    ...(melds.length === 0 && rng() < RIICHI_RATE ? { riichi: 'riichi' as const } : {}),
    seatWind: pick(rng, SEAT_WINDS),
    roundWind: pick(rng, ROUND_WINDS),
    doraIndicator: notationOf([randomDrawableKind(rng, handKinds(hand))]),
  }
}

/** 무작위 화료 손을 엔진으로 평가해 문제를 만든다. 역이 없는 손은 화료할 수 없으므로 버리고 다시 뽑는다. */
export function generateScoringProblem(seed: number): ScoringProblem {
  const rng = createRng(seed)
  for (let tries = 0; tries < MAX_TRIES; tries++) {
    const scene = randomScene(rng)
    if (sceneScore(scene) !== null) return { id: `random-${seed}`, scene }
  }
  throw new Error(`문제를 만들지 못했습니다: 시드 ${seed}`)
}
