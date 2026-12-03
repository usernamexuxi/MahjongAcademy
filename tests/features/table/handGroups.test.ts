import { describe, expect, test } from 'vitest'
import { parseTiles } from '../../../src/engine/tiles/notation'
import { groupHand } from '../../../src/features/table/model/handGroups'

function shape(notation: string): { role: string; kinds: number[] }[] {
  return groupHand(parseTiles(notation)).map((group) => ({ role: group.role, kinds: group.tiles.map((tile) => tile.kind) }))
}

describe('groupHand — 손패 묶어 보이기', () => {
  test('사용자 손 456m 34p 88p 66s 8s(퐁 222m·백 쯔모는 따로): 456m 몸통, 88p 머리, 나머지는 남는 패', () => {
    expect(shape('456m34p88p66s8s')).toEqual([
      { role: 'set', kinds: [3, 4, 5] },
      { role: 'pair', kinds: [16, 16] },
      { role: 'rest', kinds: [11, 12, 23, 23, 25] },
    ])
  })

  test('몸통 수를 가장 많이: 111222333m 은 커쯔 셋으로든 슌쯔 셋으로든 몸통 셋', () => {
    const groups = shape('111222333m')
    expect(groups.filter((group) => group.role === 'set')).toHaveLength(3)
    expect(groups.some((group) => group.role === 'rest')).toBe(false)
  })

  test('몸통이 같으면 머리가 있는 쪽, 같은 손이면 늘 같은 나눔', () => {
    expect(shape('123m55p')).toEqual([
      { role: 'set', kinds: [0, 1, 2] },
      { role: 'pair', kinds: [13, 13] },
    ])
    expect(shape('1234m')).toEqual(shape('1234m'))
  })

  test('모든 패가 정확히 한 번씩 들어간다(id 기준)', () => {
    const tiles = parseTiles('1123345m789p1z11s')
    const ids = groupHand(tiles).flatMap((group) => group.tiles.map((tile) => tile.id))
    expect([...ids].sort((a, b) => a - b)).toEqual(tiles.map((tile) => tile.id).sort((a, b) => a - b))
  })
})
