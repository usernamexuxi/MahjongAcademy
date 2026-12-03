import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, test } from 'vitest'
import { ScoreQuizDialog, type ScoreQuizControls } from '../../../src/features/result'
import { ko } from '../../../src/shared/i18n/ko'

const q = ko.hint.quiz
const noop = () => undefined
const CONTROLS: ScoreQuizControls = {
  quiz: { answer: 2600, options: [2000, 2600, 3200, 3900] },
  picked: null,
  onPick: noop,
  onSkip: noop,
  onShowResult: noop,
}
const count = (html: string, needle: string) => html.split(needle).length - 1

describe('ScoreQuizDialog — 몇 점일까?', () => {
  test('고르기 전: 제목 붙은 대화상자, 보기 4개와 건너뛰기, 정답은 아직 알려 주지 않는다', () => {
    const html = renderToStaticMarkup(<ScoreQuizDialog controls={CONTROLS} />)
    expect(html).toMatch(/role="dialog"[^>]*aria-labelledby="([^"]+)"/)
    expect(html).toContain(q.title)
    for (const option of CONTROLS.quiz.options) expect(html).toContain(`>${q.option(option)}</button>`)
    expect(html).toContain(`>${q.skip}</button>`)
    expect(html).not.toContain(q.correct(2600))
    expect(html).not.toContain(`>${q.showResult}</button>`)
    expect(count(html, ' disabled=""')).toBe(0)
  })

  test('맞히면 정답 문구와 풀이 보기 버튼, 보기는 더 못 누른다', () => {
    const html = renderToStaticMarkup(<ScoreQuizDialog controls={{ ...CONTROLS, picked: 2600 }} />)
    expect(html).toContain(q.correct(2600))
    expect(html).toContain(`>${q.showResult}</button>`)
    expect(html).not.toContain(`>${q.skip}</button>`)
    expect(count(html, ' disabled=""')).toBe(4)
  })

  test('틀리면 고른 점수와 정답을 함께 적는다', () => {
    const html = renderToStaticMarkup(<ScoreQuizDialog controls={{ ...CONTROLS, picked: 3900 }} />)
    expect(html).toContain(q.wrong(3900, 2600))
    expect(html).not.toContain(q.correct(2600))
  })
})
