import { describe, expect, test } from 'vitest'
import type { RoundAction } from '../../../src/engine/game/types'
import type { PlayerView } from '../../../src/engine/game/view'
import { reviewRound } from '../../../src/features/review/model/roundReview'
import type { Decision } from '../../../src/features/review/model/reviewTypes'
import { reviewTurn, turnMistakes } from '../../../src/features/review/model/turnReview'
import { kindOf, looseTile, makeView, type ViewSpec } from '../teach/viewHelpers'
import { dealInToRiichi, matchWith, tsumoAtStart } from './scenarios'

function myTurn(spec: ViewSpec): PlayerView {
  const view = makeView(spec)
  const legal: RoundAction[] = view.hand.map((tile) => ({ seat: 0, type: 'discard', tileId: tile.id, riichi: false }))
  return { ...view, legal }
}

function discarding(view: PlayerView, notation: string): Decision {
  const tile = view.hand.find((candidate) => candidate.kind === kindOf(notation))
  if (tile === undefined) throw new Error(`손에 ${notation} 가 없습니다`)
  return { view, action: { seat: 0, type: 'discard', tileId: tile.id, riichi: false } }
}

const HAKU_TURN = myTurn({ hand: '123m456p789s23s11z', drawn: '5z' })

describe('버림패 평가 — 그때 보이던 것으로 코치와 비교', () => {
  test('추천과 같은 패면 같음, 버린 뒤 샹텐·유효패를 함께 준다', () => {
    const turn = reviewTurn(discarding(HAKU_TURN, '5z'), 1)
    expect(turn).toMatchObject({ type: 'discard', agrees: true, mine: { kind: kindOf('5z'), shanten: 0, incoming: 8 } })
    expect(turn.type === 'discard' && turn.best).toEqual({ kind: kindOf('5z'), shanten: 0, incoming: 8 })
    expect(turnMistakes([turn])).toEqual([])
  })

  test('몸통을 깨는 패를 버리면 다름, 샹텐이 뒤로 가면 큰 실수', () => {
    const turn = reviewTurn(discarding(HAKU_TURN, '1m'), 1)
    expect(turn).toMatchObject({ type: 'discard', agrees: false, mine: { kind: kindOf('1m'), shanten: 1 } })
    expect(turnMistakes([turn])).toEqual([{ type: 'shantenLoss', turn: 1, mine: 1, best: 0 }])
  })

  test('리치 중이라 코치가 권하지 않는 차례는 평가하지 않는다', () => {
    const view = { ...HAKU_TURN, riichi: { ...HAKU_TURN.riichi, 0: 'riichi' as const } }
    expect(reviewTurn(discarding(view, '5z'), 1)).toMatchObject({ type: 'discard', advice: null, best: null, agrees: null })
  })
})

describe('울기 판단 — 간단한 기준', () => {
  const ponView = (hand: string, called: string, melds: ViewSpec['melds'] = []): PlayerView => {
    const tile = looseTile(called)
    const view = makeView({ hand, melds, callTarget: { seat: 3, tile } })
    const [a, b] = view.hand.filter((own) => own.kind === tile.kind)
    if (a === undefined || b === undefined) throw new Error('퐁할 두 장이 없습니다')
    return { ...view, legal: [{ seat: 0, type: 'pon', tileIds: [a.id, b.id] }, { seat: 0, type: 'pass' }] }
  }

  test('역패 퐁을 넘기면 다름(울어도 좋은 패)', () => {
    const view = ponView('123m456p78s55s177z', '7z')
    expect(reviewTurn({ view, action: { seat: 0, type: 'pass' } }, 1)).toMatchObject({
      type: 'call',
      advice: { advice: 'call', reason: 'yakuhai' },
      agrees: false,
    })
  })

  test('울지 않은 손의 보통 패 퐁은 넘기는 편을 권한다', () => {
    const view = ponView('1239m456p78s55s17z', '5s')
    expect(reviewTurn({ view, action: { seat: 0, type: 'pass' } }, 1)).toMatchObject({
      advice: { advice: 'pass', reason: 'keepMenzen' },
      agrees: true,
    })
  })

  test('이미 운 손이면 평가하지 않는다', () => {
    const view = ponView('9m456p78s55s17z', '5s', [{ type: 'chi', tiles: '123m', from: 3 }])
    expect(reviewTurn({ view, action: { seat: 0, type: 'pass' } }, 1)).toMatchObject({ advice: { advice: null }, agrees: null })
  })
})

describe('reviewRound — 한 국 전체', () => {
  test('리치한 사람의 현물을 들고도 방총하면 큰 실수로 짚는다', () => {
    const { decisions, end } = dealInToRiichi()
    const review = reviewRound({ index: 0, decisions, end: matchWith(end) })
    expect(review?.turns).toHaveLength(2)
    expect(review?.judged).toBe(2)
    expect(review?.mistakes).toContainEqual({
      type: 'dealInWithGenbutsu',
      turn: 2,
      tile: kindOf('1p'),
      riichiSeat: 1,
      safe: [kindOf('2z')],
    })
  })

  test('화료할 수 있던 차례에 화료했으면 같음, 넘겼으면 큰 실수', () => {
    const { decisions, end } = tsumoAtStart()
    const taken = reviewRound({ index: 0, decisions, end: matchWith(end) })
    expect(taken).toMatchObject({ judged: 1, agreed: 1, mistakes: [] })
    const view = decisions[0]?.view
    if (view?.drawn == null) throw new Error('쯔모패가 없습니다')
    const skipped: Decision = { view, action: { seat: 0, type: 'discard', tileId: view.drawn.id, riichi: false } }
    expect(reviewRound({ index: 0, decisions: [skipped], end: matchWith(end) })?.mistakes).toEqual([{ type: 'missedWin', turn: 1 }])
  })

  test('끝나지 않은 국은 복기하지 않는다', () => {
    expect(reviewRound({ index: 0, decisions: [], end: null })).toBeNull()
  })
})
