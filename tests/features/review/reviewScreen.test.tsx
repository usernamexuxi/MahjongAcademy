import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, test } from 'vitest'
import { EMPTY_RECORD, ReviewOverlay, ReviewScreen, type MatchRecord } from '../../../src/features/review'
import { mistakeLine, roundTitle, turnLines } from '../../../src/features/review/model/reviewLines'
import { reviewRound } from '../../../src/features/review/model/roundReview'
import { ko } from '../../../src/shared/i18n/ko'
import { dealInToRiichi, matchWith, tsumoAtStart } from './scenarios'

function recordOf(): MatchRecord {
  const dealIn = dealInToRiichi()
  const tsumo = tsumoAtStart()
  return {
    rounds: [
      { index: 0, decisions: dealIn.decisions, end: matchWith(dealIn.end) },
      { index: 1, decisions: tsumo.decisions, end: matchWith(tsumo.end) },
      { index: 2, decisions: [], end: null },
    ],
  }
}

describe('ReviewScreen', () => {
  const record = recordOf()
  const first = record.rounds[0]
  if (first?.end == null) throw new Error('첫 국이 없습니다')
  const review = reviewRound(first)
  if (review === null) throw new Error('복기가 없습니다')
  const html = renderToStaticMarkup(<ReviewScreen record={record} onClose={() => undefined} />)

  test('끝난 국만 고를 수 있고 첫 국을 펼친다', () => {
    expect(html.split('aria-pressed=').length - 1).toBe(2)
    expect(html).toContain(roundTitle(first.end!))
    expect(html).toContain('aria-pressed="true"')
  })

  test('요약: 일치율과 현물 방총 실수', () => {
    expect(html).toContain(ko.review.agreement(review.agreed, review.judged))
    const dealIn = review.mistakes.find((mistake) => mistake.type === 'dealInWithGenbutsu')
    if (dealIn === undefined) throw new Error('방총 실수가 없습니다')
    expect(html).toContain(mistakeLine(dealIn))
  })

  test('첫 차례를 풀이하고, 차례 번호로 바로 갈 수 있다', () => {
    expect(html).toContain(ko.review.turnTitle(1, 2))
    const turn = review.turns[0]
    if (turn === undefined) throw new Error('차례가 없습니다')
    for (const line of turnLines(turn)) expect(html).toContain(line)
    expect(html).toContain('aria-current="step"')
  })

  test('국 결과는 화료 풀이(역)를 보여 준다', () => {
    expect(html).toContain(ko.review.outcomeHeading)
    expect(html).toContain(ko.yaku.doubleRiichi)
  })

  test('국 결과 창에서 열면 그 국부터, 대화상자로 겹친다', () => {
    const overlay = renderToStaticMarkup(<ReviewOverlay record={record} initialRound={1} onClose={() => undefined} />)
    expect(overlay).toContain('role="dialog"')
    expect(overlay).toContain(ko.review.callAdvice.win)
  })

  test('끝난 국이 없으면 알린다', () => {
    expect(renderToStaticMarkup(<ReviewScreen record={EMPTY_RECORD} onClose={() => undefined} />)).toContain(ko.review.empty)
  })
})
