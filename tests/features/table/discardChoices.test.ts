import { describe, expect, test } from 'vitest'
import type { Seat } from '../../../src/engine/game/types'
import { toPlayerView } from '../../../src/engine/game/view'
import { discardChoices } from '../../../src/features/table/model/discardChoices'
import { ITTSU_WAIT_14P, NO_RED_RULES, NOTEN_B, NOTEN_C, NOTEN_D, startRound } from '../../engine/game/roundHelpers'

/** 친(0)이 일기통관 텐파이에 9s 를 쯔모했다. 9s 나 1p 를 버려야 텐파이가 유지되고 나머지는 깨진다. */
const HANDS: Record<Seat, string> = { 0: ITTSU_WAIT_14P, 1: NOTEN_B, 2: NOTEN_C, 3: NOTEN_D }

function dealerView() {
  return toPlayerView(startRound({ hands: HANDS, draws: '9s', rules: NO_RED_RULES }), 0)
}

function ids(choices: { tileId: number }[]): number[] {
  return choices.map((choice) => choice.tileId).sort((a, b) => a - b)
}

describe('discardChoices — 리치 선택', () => {
  test('리치를 고르지 않았으면 손패 14장 모두 보통 타패로 열린다', () => {
    const view = dealerView()
    const result = discardChoices(view, null)
    expect(result.canRiichi).toBe(true)
    expect(result.riichiMode).toBe(false)
    expect(result.choices).toHaveLength(view.hand.length)
    expect(result.choices.every((choice) => !choice.riichi)).toBe(true)
  })

  test('리치 선택 중에는 텐파이를 유지하는 리치 타패만 열린다', () => {
    const view = dealerView()
    const result = discardChoices(view, view)
    const expected = view.legal.flatMap((action) => (action.type === 'discard' && action.riichi ? [action.tileId] : []))
    expect(result.riichiMode).toBe(true)
    expect(expected.length).toBeGreaterThan(0)
    expect(expected.length).toBeLessThan(view.hand.length)
    expect(ids(result.choices)).toEqual([...expected].sort((a, b) => a - b))
    expect(result.choices.every((choice) => choice.riichi)).toBe(true)
  })

  test('취소(선택 없음)하면 보통 타패로 돌아간다', () => {
    const view = dealerView()
    expect(discardChoices(view, view).riichiMode).toBe(true)
    const cancelled = discardChoices(view, null)
    expect(cancelled.riichiMode).toBe(false)
    expect(cancelled.choices).toHaveLength(view.hand.length)
    expect(cancelled.choices.every((choice) => !choice.riichi)).toBe(true)
  })

  test('국면이 바뀌어 새 뷰가 오면 리치 선택이 풀린다', () => {
    const selected = dealerView()
    const next = dealerView()
    const result = discardChoices(next, selected)
    expect(result.riichiMode).toBe(false)
    expect(result.choices.every((choice) => !choice.riichi)).toBe(true)
  })
})
