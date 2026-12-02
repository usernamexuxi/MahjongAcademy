import type { RuleSet } from '../rules/ruleset'
import { createRng, shuffle } from './rng'
import type { Tile } from './tile'

export interface Wall {
  live: Tile[]
  dead: Tile[]
  doraIndicatorCount: number
}

const KIND_COUNT = 34
const COPIES_PER_KIND = 4
const DEAD_WALL_SIZE = 14
const RED_FIVE_KINDS: readonly number[] = [4, 13, 22]

/** id 순서로 늘어놓은 136장. 빨간 5 여부는 규칙을 따른다. */
export function orderedTiles(rules: RuleSet): Tile[] {
  const tiles: Tile[] = []
  for (let kind = 0; kind < KIND_COUNT; kind++) {
    for (let copy = 0; copy < COPIES_PER_KIND; copy++) {
      const red = rules.redFives === 3 && copy === 0 && RED_FIVE_KINDS.includes(kind)
      tiles.push({ id: kind * COPIES_PER_KIND + copy, kind, red })
    }
  }
  return tiles
}

export function buildWall(rules: RuleSet, seed: number): Wall {
  const shuffled = shuffle(orderedTiles(rules), createRng(seed))
  const liveSize = shuffled.length - DEAD_WALL_SIZE
  return {
    live: shuffled.slice(0, liveSize),
    dead: shuffled.slice(liveSize),
    doraIndicatorCount: 1,
  }
}
