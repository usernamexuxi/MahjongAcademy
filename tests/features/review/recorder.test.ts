import { describe, expect, test } from 'vitest'
import type { PlayerView } from '../../../src/engine/game/view'
import {
  EMPTY_RECORD,
  endedRounds,
  MAX_DECISIONS_PER_ROUND,
  MAX_ROUNDS,
  recordDecision,
  recordRoundEnd,
  roundIndexOf,
} from '../../../src/features/review/model/recorder'
import type { Decision } from '../../../src/features/review/model/reviewTypes'
import { makeView } from '../teach/viewHelpers'
import { nextRound, startMatch } from '../../../src/engine/game/match'
import { NO_RED_RULES } from '../../engine/game/roundHelpers'
import { matchWith, tsumoAtStart } from './scenarios'

function choiceView(): PlayerView {
  const view = makeView({ hand: '123m456p789s23s11z', drawn: '5z' })
  return { ...view, legal: view.hand.map((tile) => ({ seat: 0, type: 'discard', tileId: tile.id, riichi: false })) }
}

function discardOf(view: PlayerView): Decision {
  const action = view.legal[0]
  if (action === undefined) throw new Error('고를 행동이 없습니다')
  return { view, action, timedOut: false }
}

describe('recordDecision — 내 선택을 국마다 모은다', () => {
  test('국 번호별로 쌓는다', () => {
    const first = discardOf(choiceView())
    const second = discardOf(choiceView())
    const record = recordDecision(recordDecision(EMPTY_RECORD, 0, first), 1, second)
    expect(record.rounds.map((round) => [round.index, round.decisions])).toEqual([
      [0, [first]],
      [1, [second]],
    ])
  })

  test('같은 뷰에서 두 번 누른 것은 처음 것만 남긴다(엔진도 두 번째를 버린다)', () => {
    const decision = discardOf(choiceView())
    const record = recordDecision(recordDecision(EMPTY_RECORD, 0, decision), 0, { ...decision, action: { seat: 0, type: 'pass' } })
    expect(record.rounds[0]?.decisions).toEqual([decision])
  })

  test('고를 것이 하나뿐이던 차례(리치 뒤 쯔모기리)는 선택이 아니라 남기지 않는다', () => {
    const view = choiceView()
    const only = { ...view, legal: view.legal.slice(0, 1) }
    expect(recordDecision(EMPTY_RECORD, 0, discardOf(only))).toBe(EMPTY_RECORD)
  })

  test('국마다·대국마다 상한이 있어 기록이 끝없이 늘지 않는다', () => {
    let record = EMPTY_RECORD
    for (let i = 0; i < MAX_DECISIONS_PER_ROUND + 5; i++) record = recordDecision(record, 0, discardOf(choiceView()))
    expect(record.rounds[0]?.decisions).toHaveLength(MAX_DECISIONS_PER_ROUND)
    for (let index = 1; index < MAX_ROUNDS + 5; index++) record = recordDecision(record, index, discardOf(choiceView()))
    expect(record.rounds).toHaveLength(MAX_ROUNDS)
  })
})

describe('recordRoundEnd — 끝난 국을 붙인다', () => {
  test('선택이 없던 국도 끝나면 남고, 같은 국을 다시 알리면 덮어쓴다', () => {
    const { end } = tsumoAtStart()
    const match = matchWith(end)
    const once = recordRoundEnd(EMPTY_RECORD, 0, match)
    expect(once.rounds).toEqual([{ index: 0, decisions: [], end: match }])
    const again = recordRoundEnd(once, 0, match)
    expect(again).toBe(once)
    expect(endedRounds(again)).toEqual([end])
  })

  test('끝나지 않은 국은 endedRounds 에 들지 않는다', () => {
    const record = recordDecision(EMPTY_RECORD, 0, discardOf(choiceView()))
    expect(endedRounds(record)).toEqual([])
  })
})

describe('roundIndexOf — 국 번호', () => {
  test('끝난 국을 반영해도 대국이 끝나 같은 국이 남으면 번호가 그대로다', () => {
    const single = startMatch({ ...NO_RED_RULES, length: 'single' }, 3)
    const { end } = tsumoAtStart()
    const ended = { ...single, dealer: end.dealer, round: end }
    expect(roundIndexOf(ended)).toBe(0)
    const finished = nextRound(ended)
    expect(finished.finished).toBe(true)
    expect(roundIndexOf(finished)).toBe(0)
    const record = recordRoundEnd(recordRoundEnd(EMPTY_RECORD, roundIndexOf(ended), ended), roundIndexOf(finished), finished)
    expect(endedRounds(record)).toEqual([end])
  })

  test('다음 국이 시작되면 다음 번호', () => {
    const east = startMatch({ ...NO_RED_RULES, length: 'east' }, 3)
    const { end } = tsumoAtStart()
    const next = nextRound({ ...east, dealer: end.dealer, round: end })
    expect(next.finished).toBe(false)
    expect(roundIndexOf(next)).toBe(1)
  })
})
