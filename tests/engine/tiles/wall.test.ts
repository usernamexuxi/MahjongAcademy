import { describe, expect, test } from 'vitest'
import { STANDARD_RULES } from '../../../src/engine/rules/ruleset'
import { buildWall } from '../../../src/engine/tiles/wall'

const allTiles = (seed: number, rules = STANDARD_RULES) => {
  const wall = buildWall(rules, seed)
  return { wall, tiles: [...wall.live, ...wall.dead] }
}

describe('buildWall', () => {
  test('136장이고 id가 겹치지 않으며 dead는 14장이다', () => {
    const { wall, tiles } = allTiles(1)
    expect(tiles).toHaveLength(136)
    expect(new Set(tiles.map((t) => t.id)).size).toBe(136)
    expect(wall.dead).toHaveLength(14)
    expect(wall.live).toHaveLength(122)
    expect(wall.doraIndicatorCount).toBe(1)
  })

  test('kind마다 정확히 4장이고 id는 kind*4+순번이다', () => {
    const { tiles } = allTiles(1)
    for (let kind = 0; kind < 34; kind++) {
      const ids = tiles.filter((t) => t.kind === kind).map((t) => t.id).sort((a, b) => a - b)
      expect(ids).toEqual([kind * 4, kind * 4 + 1, kind * 4 + 2, kind * 4 + 3])
    }
  })

  test('빨간 5는 kind 4·13·22에 한 장씩이다', () => {
    const { tiles } = allTiles(1)
    const reds = tiles.filter((t) => t.red)
    expect(reds.map((t) => t.kind).sort((a, b) => a - b)).toEqual([4, 13, 22])
  })

  test('redFives 0이면 빨간 패가 없다', () => {
    const { tiles } = allTiles(1, { ...STANDARD_RULES, redFives: 0 })
    expect(tiles.filter((t) => t.red)).toHaveLength(0)
  })

  test('같은 시드는 같은 순서, 다른 시드는 다른 순서다', () => {
    const ids = (seed: number) => allTiles(seed).tiles.map((t) => t.id)
    expect(ids(1)).toEqual(ids(1))
    expect(ids(1)).not.toEqual(ids(2))
  })
})
