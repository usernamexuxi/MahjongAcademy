import { describe, expect, test } from 'vitest'
import type { RoundAction } from '../../../src/engine/game/types'
import type { PlayerView } from '../../../src/engine/game/view'
import { reviewRound } from '../../../src/features/review/model/roundReview'
import { mistakeLine, turnLines, verdictOf } from '../../../src/features/review/model/reviewLines'
import { ko } from '../../../src/shared/i18n/ko'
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
  return { view, action: { seat: 0, type: 'discard', tileId: tile.id, riichi: false }, timedOut: false }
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

describe('시간 초과 자동 처리 — 내 선택이 아니다', () => {
  test('자동 타패는 샹텐이 뒤로 가도 평가·실수에 넣지 않고 「시간 초과로 자동 처리」로 보인다', () => {
    const turn = reviewTurn({ ...discarding(HAKU_TURN, '1m'), timedOut: true }, 1)
    expect(turn).toMatchObject({ type: 'discard', agrees: null })
    expect(turnMistakes([turn])).toEqual([])
    expect(verdictOf(turn)).toBe('timedOut')
    expect(ko.review.verdict.timedOut).toBe('시간 초과로 자동 처리')
    expect(turnLines(turn)[0]).toBe(ko.review.timedOutNote)
  })

  test('자동 넘김은 화료를 넘겼어도 실수가 아니다', () => {
    const { decisions, end } = tsumoAtStart()
    const view = decisions[0]?.view
    if (view?.drawn == null) throw new Error('쯔모패가 없습니다')
    const skipped: Decision = { view, action: { seat: 0, type: 'discard', tileId: view.drawn.id, riichi: false }, timedOut: true }
    expect(reviewRound({ index: 0, decisions: [skipped], end: matchWith(end) })).toMatchObject({ judged: 0, mistakes: [] })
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
    expect(reviewTurn({ view, action: { seat: 0, type: 'pass' }, timedOut: false }, 1)).toMatchObject({
      type: 'call',
      advice: { advice: 'call', reason: 'yakuhai' },
      agrees: false,
    })
  })

  test('울지 않은 손의 보통 패 퐁은 넘기는 편을 권한다', () => {
    const view = ponView('1239m456p78s55s17z', '5s')
    expect(reviewTurn({ view, action: { seat: 0, type: 'pass' }, timedOut: false }, 1)).toMatchObject({
      advice: { advice: 'pass', reason: 'keepMenzen' },
      agrees: true,
    })
  })

  test('이미 운 손이면 평가하지 않는다', () => {
    const view = ponView('9m456p78s55s17z', '5s', [{ type: 'chi', tiles: '123m', from: 3 }])
    expect(reviewTurn({ view, action: { seat: 0, type: 'pass' }, timedOut: false }, 1)).toMatchObject({ advice: { advice: null }, agrees: null })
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

  /** 마지막 결정의 뷰만 바꾼다: 리치 선언패를 9만으로(현물 남이 사라진다), 도라 표시패를 바꿔 본다. */
  function withoutGenbutsu(doraIndicator: string): Decision[] {
    const { decisions } = dealInToRiichi()
    const [first, last] = decisions
    if (first === undefined || last === undefined) throw new Error('결정이 둘이 아닙니다')
    const pond = last.view.ponds[1].map((entry) => ({ ...entry, tile: { ...entry.tile, kind: kindOf('9m') } }))
    const view = { ...last.view, ponds: { ...last.view.ponds, 1: pond }, doraIndicators: [kindOf(doraIndicator)] }
    return [first, { ...last, view }]
  }

  test('현물이 없어도 위험도가 더 낮은 패가 있었는데 방총하면 큰 실수로 짚는다', () => {
    // 도라가 1통이 되어 버린 1통은 「위험」, 손의 1만·1삭은 근거 있는 끝패라 「조금 위험」이다.
    const review = reviewRound({ index: 0, decisions: withoutGenbutsu('9p'), end: matchWith(dealInToRiichi().end) })
    expect(review?.mistakes).toContainEqual({
      type: 'dealInSafer',
      turn: 2,
      tile: kindOf('1p'),
      riichiSeat: 1,
      tier: 'mid',
      safer: [kindOf('1m'), kindOf('1s')],
      saferTier: 'low',
    })
    const mistake = review?.mistakes.find((candidate) => candidate.type === 'dealInSafer')
    if (mistake === undefined) throw new Error('방총 실수가 없습니다')
    const line = mistakeLine(mistake)
    for (const part of [ko.defense.tiers.mid, ko.defense.tiers.low, ko.tile(kindOf('1m')), ko.tile(kindOf('1s'))]) expect(line).toContain(part)
  })

  test('버린 패가 그때 가장 안전한 단계였으면 방총해도 실수로 짚지 않는다', () => {
    const review = reviewRound({ index: 0, decisions: withoutGenbutsu('2z'), end: matchWith(dealInToRiichi().end) })
    expect(review?.mistakes.filter((mistake) => mistake.type.startsWith('dealIn'))).toEqual([])
  })

  test('화료할 수 있던 차례에 화료했으면 같음, 넘겼으면 큰 실수', () => {
    const { decisions, end } = tsumoAtStart()
    const taken = reviewRound({ index: 0, decisions, end: matchWith(end) })
    expect(taken).toMatchObject({ judged: 1, agreed: 1, mistakes: [] })
    const view = decisions[0]?.view
    if (view?.drawn == null) throw new Error('쯔모패가 없습니다')
    const skipped: Decision = { view, action: { seat: 0, type: 'discard', tileId: view.drawn.id, riichi: false }, timedOut: false }
    expect(reviewRound({ index: 0, decisions: [skipped], end: matchWith(end) })?.mistakes).toEqual([{ type: 'missedWin', turn: 1 }])
  })

  test('시간 초과로 자동 처리된 방총 타패는 큰 실수로 짚지 않는다', () => {
    const [first, last] = withoutGenbutsu('9p')
    if (first === undefined || last === undefined) throw new Error('결정이 둘이 아닙니다')
    const review = reviewRound({ index: 0, decisions: [first, { ...last, timedOut: true }], end: matchWith(dealInToRiichi().end) })
    expect(review?.mistakes.filter((mistake) => mistake.type.startsWith('dealIn'))).toEqual([])
  })

  test('끝나지 않은 국은 복기하지 않는다', () => {
    expect(reviewRound({ index: 0, decisions: [], end: null })).toBeNull()
  })
})
