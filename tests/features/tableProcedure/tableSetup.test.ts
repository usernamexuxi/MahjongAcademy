import { describe, expect, test } from 'vitest'
import { createRng } from '../../../src/engine/tiles/rng'
import { seatByDice } from '../../../src/features/tableProcedure/model/dice'
import { breakWall, dealtTiles, decideDealer, shuffledWinds } from '../../../src/features/tableProcedure/model/tableSetup'

describe('seatByDice — 책 §2.1·§2.3.1 의 눈 합 표', () => {
  test.each([
    [[1, 5, 9], 0],
    [[2, 6, 10], 1],
    [[3, 7, 11], 2],
    [[4, 8, 12], 3],
  ] as const)('%j 는 굴린 사람에게서 반시계로 %i 번째 자리', (sums, offset) => {
    for (const sum of sums) expect(seatByDice(sum)).toBe(offset)
  })
})

describe('decideDealer', () => {
  test('처음 합 10 이면 남가가 두 번째로 굴리고, 그 합 8 이면 두 번째로 굴린 사람의 왼쪽이 첫 친', () => {
    const decision = decideDealer([4, 6], [3, 5])
    expect(decision.secondRoller).toBe(1)
    expect(decision.dealerFromSecond).toBe(3)
    // 남가(1)의 왼쪽(3) = 가동 자신(0).
    expect(decision.dealer).toBe(0)
  })
})

describe('breakWall · dealtTiles', () => {
  test('친이 굴린 합으로 패산 주인과 떼어 놓을 단 수를 정한다', () => {
    expect(breakWall([3, 4])).toEqual({ dice: [3, 4], wallOwner: 2, stacksFromRight: 7 })
  })

  test('배패는 자 13장, 친 14장', () => {
    expect(dealtTiles(false)).toBe(13)
    expect(dealtTiles(true)).toBe(14)
  })
})

describe('shuffledWinds', () => {
  test('바람패 넷을 하나씩 빠짐없이 섞는다', () => {
    for (let seed = 0; seed < 50; seed++) expect([...shuffledWinds(createRng(seed))].sort()).toEqual([0, 1, 2, 3])
  })
})
