import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, test } from 'vitest'
import { parseKinds } from '../../../src/engine/tiles/notation'
import { TutorialScreen } from '../../../src/features/tutorial'
import { LESSONS } from '../../../src/features/tutorial/content/lessons'
import type { Lesson, Question } from '../../../src/features/tutorial/content/types'
import { canGoNext, canGoPrev, nextProgress, prevProgress, START_PROGRESS } from '../../../src/features/tutorial/model/progress'
import { LessonView } from '../../../src/features/tutorial/ui/LessonView'
import { PageView } from '../../../src/features/tutorial/ui/PageView'
import {
  CompleteResult,
  NameTileResult,
  PickSetResult,
  WaitsResult,
  WinTypeResult,
} from '../../../src/features/tutorial/ui/questions/results'
import { ko } from '../../../src/shared/i18n/ko'

const t = ko.tutorial
const noop = () => undefined

function questionOf<K extends Question['kind']>(kind: K, id: string): Extract<Question, { kind: K }> {
  for (const lesson of LESSONS) {
    for (const page of lesson.pages) {
      if (page.kind === kind && page.id === id) return page as Extract<Question, { kind: K }>
    }
  }
  throw new Error(`콘텐츠에 ${kind} ${id} 문제가 없습니다`)
}

function lessonAt(index: number): Lesson {
  const lesson = LESSONS[index]
  if (lesson === undefined) throw new Error(`레슨 ${index} 가 없습니다`)
  return lesson
}

describe('진행 규칙', () => {
  const lesson = lessonAt(0)
  const total = lesson.pages.length

  test('설명 장은 바로 넘어가고, 문제는 답한 뒤에만 넘어간다', () => {
    const explain = lesson.pages.find((page) => page.kind === 'explain')
    const question = lesson.pages.find((page) => page.kind !== 'explain')
    if (!explain || !question) throw new Error('레슨에 설명·문제가 모두 있어야 합니다')
    expect(canGoNext(START_PROGRESS, explain)).toBe(true)
    expect(canGoNext(START_PROGRESS, question)).toBe(false)
    expect(canGoNext({ ...START_PROGRESS, answered: true }, question)).toBe(true)
  })

  test('다음 장으로 가면 답한 표시가 지워지고, 마지막 장 다음은 끝이다', () => {
    expect(nextProgress({ index: 0, reached: 0, answered: true, finished: false }, total)).toEqual({
      index: 1,
      reached: 1,
      answered: false,
      finished: false,
    })
    expect(nextProgress({ index: total - 1, reached: total - 1, answered: true, finished: false }, total).finished).toBe(true)
  })

  test('첫 장에서는 이전으로 갈 수 없다', () => {
    expect(canGoPrev(START_PROGRESS)).toBe(false)
    expect(prevProgress(START_PROGRESS)).toEqual(START_PROGRESS)
  })

  test('이전으로 돌아간 문제는 답하지 않은 새 화면이지만, 이미 지나간 장이라 다음은 열려 있다', () => {
    const questionIndex = lesson.pages.findIndex((page) => page.kind !== 'explain')
    const question = lesson.pages[questionIndex]
    if (question === undefined) throw new Error('레슨에 문제가 있어야 합니다')
    const atQuestion = { index: questionIndex, reached: questionIndex, answered: true, finished: false }
    const back = prevProgress(nextProgress(atQuestion, total))
    expect(back).toEqual({ index: questionIndex, reached: questionIndex + 1, answered: false, finished: false })
    expect(canGoNext(back, question)).toBe(true)
    expect(nextProgress(back, total).index).toBe(questionIndex + 1)
  })

  test('처음 온 문제는 여전히 답해야 넘어간다', () => {
    const questionIndex = lesson.pages.findIndex((page) => page.kind !== 'explain')
    const question = lesson.pages[questionIndex]
    if (question === undefined) throw new Error('레슨에 문제가 있어야 합니다')
    expect(canGoNext({ index: questionIndex, reached: questionIndex, answered: false, finished: false }, question)).toBe(false)
  })
})

describe('TutorialScreen 레슨 목록', () => {
  const html = renderToStaticMarkup(<TutorialScreen onBack={noop} />)

  test('모든 레슨의 제목과 시작 버튼, 단계 선택으로 버튼', () => {
    for (const lesson of LESSONS) expect(html).toContain(lesson.title)
    expect(html.split(`>${t.start}<`).length - 1).toBe(LESSONS.length)
    expect(html).toContain(`>${t.backToLevels}<`)
  })
})

describe('LessonView 첫 장', () => {
  const lesson = lessonAt(0)
  const html = renderToStaticMarkup(<LessonView lesson={lesson} hasNextLesson onNextLesson={noop} onList={noop} />)

  test('레슨 제목·쪽 번호·다음 버튼·목록 버튼', () => {
    expect(html).toContain(lesson.title)
    expect(html).toContain(t.pageOf(1, lesson.pages.length))
    expect(html).toContain(`>${t.next}<`)
    expect(html).toMatch(new RegExp(`<button[^>]*disabled=""[^>]*>${t.prev}</button>`))
    expect(html).toContain(`>${t.backToList}<`)
  })
})

describe('문제 첫 화면', () => {
  test('이름 맞히기는 보기마다 패 이름 버튼', () => {
    const question = questionOf('nameTile', 'q-5p')
    const html = renderToStaticMarkup(<PageView page={question} onAnswered={noop} />)
    expect(html).toContain(t.prompts.nameTile)
    for (const kind of parseKinds(question.choices)) expect(html).toContain(`>${ko.tile(kind)}</button>`)
  })

  test('몸통 고르기는 손패를 누를 수 있는 버튼으로 보여 주고, 3장 전에는 확인을 막는다', () => {
    const question = questionOf('pickSet', 'q-koutsu')
    const html = renderToStaticMarkup(<PageView page={question} onAnswered={noop} />)
    expect(html).toContain(t.prompts.pickSet)
    expect(html.split('aria-pressed="false"').length - 1).toBe(parseKinds(question.hand).length)
    expect(html).toMatch(/<button[^>]*disabled=""[^>]*>확인<\/button>/)
  })

  test('완성 판단은 두 버튼, 대기패는 보기 패 버튼, 쯔모·론은 상황 문장과 두 버튼', () => {
    expect(renderToStaticMarkup(<PageView page={questionOf('complete', 'q-honor')} onAnswered={noop} />)).toContain(`>${t.no}<`)
    const waits = questionOf('waits', 'q-nobetan')
    const waitsHtml = renderToStaticMarkup(<PageView page={waits} onAnswered={noop} />)
    expect(waitsHtml.split('aria-pressed="false"').length - 1).toBe(parseKinds(waits.choices).length)
    const win = renderToStaticMarkup(<PageView page={questionOf('winType', 'q-ron')} onAnswered={noop} />)
    expect(win).toContain(t.situation.discard)
    expect(win).toContain(`>${ko.action.tsumo}<`)
    expect(win).toContain(`>${ko.action.ron}<`)
  })
})

describe('정답 풀이(엔진이 구한 답을 보여 준다)', () => {
  test('이름: 패 이름과 무늬 설명', () => {
    const html = renderToStaticMarkup(<NameTileResult question={questionOf('nameTile', 'q-5p')} />)
    expect(html).toContain(t.tileIs(ko.tile(parseKinds('5p')[0] ?? -1)))
    expect(html).toContain(t.suitHint.p)
  })

  test('몸통: 고른 3장의 판정과 손에 있는 몸통 목록', () => {
    const html = renderToStaticMarkup(<PickSetResult question={questionOf('pickSet', 'q-mixed')} picked={parseKinds('34m5p')} />)
    expect(html).toContain(t.pickedNone)
    expect(html).toContain(t.setsInHand)
    expect(html).toContain(t.block.shuntsu)
  })

  test('완성: 완성이면 나눈 모양(머리·몸통), 아니면 이유', () => {
    const done = renderToStaticMarkup(<CompleteResult question={questionOf('complete', 'q-double')} />)
    expect(done).toContain(t.isComplete)
    expect(done).toContain(t.block.pair)
    expect(done.split(t.block.shuntsu).length - 1).toBe(3)
    const broken = questionOf('complete', 'q-broken')
    const notDone = renderToStaticMarkup(<CompleteResult question={broken} />)
    expect(notDone).toContain(t.isNotComplete)
    expect(notDone).toContain(broken.why)
  })

  test('대기패: 엔진이 구한 대기패 이름을 모두 보여 준다', () => {
    const question = questionOf('waits', 'q-nobetan')
    const html = renderToStaticMarkup(<WaitsResult question={question} />)
    for (const kind of parseKinds('25m')) expect(html).toContain(ko.tile(kind))
    expect(html).toContain(question.why)
  })

  test('쯔모·론: 이유 문장', () => {
    expect(renderToStaticMarkup(<WinTypeResult question={questionOf('winType', 'q-tsumo')} />)).toContain(t.winTypeWhy.tsumo)
  })
})
