import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, test } from 'vitest'
import { parseKinds } from '../../../src/engine/tiles/notation'
import { TutorialScreen } from '../../../src/features/tutorial'
import { LESSON_SETS } from '../../../src/features/tutorial/content/lessonSets'
import type { Lesson, Question } from '../../../src/features/tutorial/content/types'
import { canGoNext, canGoPrev, nextProgress, prevProgress, START_PROGRESS } from '../../../src/features/tutorial/model/progress'
import { CallResult, FuritenResult, YakuResult } from '../../../src/features/tutorial/ui/questions/level2Results'
import { HandCountResult, NextTurnResult } from '../../../src/features/tutorial/ui/questions/flowResults'
import { TableMap } from '../../../src/features/tutorial/ui/parts/TableMap'
import { ExplainView } from '../../../src/features/tutorial/ui/ExplainView'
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
const LESSONS = LESSON_SETS[1]
const noop = () => undefined

function questionOf<K extends Question['kind']>(kind: K, id: string): Extract<Question, { kind: K }> {
  for (const lesson of Object.values(LESSON_SETS).flat()) {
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
  test.each([1, 2] as const)('%i단계: 그 단계 제목, 그 단계 레슨의 제목과 시작 버튼, 단계 선택으로 버튼', (level) => {
    const html = renderToStaticMarkup(<TutorialScreen level={level} onBack={noop} />)
    const lessons = LESSON_SETS[level]
    expect(html).toContain(t.heading(level))
    for (const lesson of lessons) expect(html).toContain(lesson.title)
    expect(html.split(`>${t.start}<`).length - 1).toBe(lessons.length)
    expect(html).toContain(`>${t.backToLevels}<`)
  })

  test('단계마다 다른 레슨이 나온다', () => {
    const level2 = renderToStaticMarkup(<TutorialScreen level={2} onBack={noop} />)
    for (const lesson of LESSON_SETS[1]) expect(level2).not.toContain(`<strong>${lesson.title}</strong>`)
  })
})

describe('LessonView 첫 장', () => {
  const lesson = lessonAt(0)
  const html = renderToStaticMarkup(<LessonView lesson={lesson} hasNextLesson finalNote={t.allDone[1]} onNextLesson={noop} onList={noop} />)

  test('레슨 제목·쪽 번호·다음 버튼·목록 버튼', () => {
    expect(html).toContain(lesson.title)
    expect(html).toContain(t.pageOf(1, lesson.pages.length))
    expect(html).toContain(`>${t.next}<`)
    expect(html).not.toContain(`>${t.prev}<`)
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

describe('울기·역·후리텐 문제 첫 화면', () => {
  test('울기: 버린 사람 방향과 할 수 있다/없다 버튼', () => {
    const html = renderToStaticMarkup(<PageView page={questionOf('call', 'q-chi-across')} onAnswered={noop} />)
    expect(html).toContain(t.prompts.call(t.callName.chi))
    expect(html).toContain(t.callFrom.across)
    expect(html).toContain(`>${t.can}<`)
    expect(html).toContain(`>${t.cannot}<`)
  })

  test('화료 가능: 운 패와 멘젠 아님·론·리치 없음 상황', () => {
    const html = renderToStaticMarkup(<PageView page={questionOf('canWin', 'q-open')} onAnswered={noop} />)
    expect(html).toContain(t.prompts.canWin)
    expect(html).toContain(t.melds)
    for (const line of [t.opened, t.byRon, t.riichiOff]) expect(html).toContain(line)
  })

  test('역 고르기: 기본 역 6개 버튼, 고르기 전에는 확인을 막는다', () => {
    const html = renderToStaticMarkup(<PageView page={questionOf('pickYaku', 'q-riichi-tsumo')} onAnswered={noop} />)
    for (const name of Object.values(t.basicYaku)) expect(html).toContain(`>${name}</button>`)
    expect(html).toMatch(/<button[^>]*disabled=""[^>]*>확인<\/button>/)
    for (const line of [t.menzen, t.byTsumo, t.riichiOn]) expect(html).toContain(line)
  })

  test('후리텐: 내 버림패와 남이 버린 패', () => {
    const html = renderToStaticMarkup(<PageView page={questionOf('furiten', 'q-discarded')} onAnswered={noop} />)
    expect(html).toContain(t.prompts.furiten)
    expect(html).toContain(t.discards)
    expect(html).toContain(t.discardedTile)
  })
})

describe('울기·역·후리텐 풀이(엔진이 구한 답)', () => {
  test('울기: 못 하는 이유', () => {
    expect(renderToStaticMarkup(<CallResult question={questionOf('call', 'q-chi-across')} />)).toContain(t.callWhy.chiOnlyFromLeft)
    expect(renderToStaticMarkup(<CallResult question={questionOf('call', 'q-kan')} />)).toContain(t.callWhy.needTriplet)
  })

  test('역: 없으면 화료 불가, 있으면 역 이름', () => {
    expect(renderToStaticMarkup(<YakuResult scene={questionOf('canWin', 'q-no-riichi').win} />)).toContain(t.noYakuResult)
    const html = renderToStaticMarkup(<YakuResult scene={questionOf('pickYaku', 'q-iipeikou').win} />)
    for (const id of ['riichi', 'tanyao', 'pinfu', 'iipeikou'] as const) expect(html).toContain(t.basicYaku[id])
    expect(html).not.toContain(t.basicYaku.menzenTsumo)
  })

  test('후리텐: 버린 대기패 이름과 이유, 아니면 론 가능', () => {
    const html = renderToStaticMarkup(<FuritenResult question={questionOf('furiten', 'q-discarded')} />)
    expect(html).toContain(t.furitenYes(ko.tile(parseKinds('6s')[0] ?? -1)))
    expect(renderToStaticMarkup(<FuritenResult question={questionOf('furiten', 'q-safe')} />)).toContain(t.furitenNo)
  })

  test('설명 장의 화료 장면은 엔진이 찾은 역(없음)을 함께 보여 준다', () => {
    const page = LESSON_SETS[2].flatMap((lesson) => [...lesson.pages]).find((p) => p.kind === 'explain' && p.win !== undefined)
    if (page?.kind !== 'explain') throw new Error('화료 장면이 있는 설명 장이 없습니다')
    expect(renderToStaticMarkup(<ExplainView page={page} />)).toContain(t.noYakuResult)
  })
})

describe('한 판의 흐름 문제', () => {
  test('손패 장수: 장수 보기 버튼과 풀이', () => {
    const question = questionOf('handCount', 'q-after-draw')
    const html = renderToStaticMarkup(<PageView page={question} onAnswered={noop} />)
    expect(html).toContain(t.prompts.handCount.afterDraw)
    for (const count of question.choices) expect(html).toContain(`>${t.tileCount(count)}</button>`)
    expect(renderToStaticMarkup(<HandCountResult />)).toContain(t.handCountWhy(13))
  })

  test('다음 차례: 세 방향 버튼과 풀이', () => {
    const html = renderToStaticMarkup(<PageView page={questionOf('nextTurn', 'q-next')} onAnswered={noop} />)
    for (const label of Object.values(t.direction)) expect(html).toContain(`>${label}</button>`)
    expect(renderToStaticMarkup(<NextTurnResult />)).toContain(t.nextTurnWhy)
  })
})

describe('화면 보는 법(실제 대국 화면과 같은 문구)', () => {
  const allText = LESSON_SETS[1].flatMap((lesson) => lesson.pages.flatMap((page) => (page.kind === 'explain' ? [page.text] : []))).join(' ')

  test('1단계 설명은 대국 화면의 버튼 이름을 그대로 쓴다', () => {
    const labels = [ko.action.chi, ko.action.pon, ko.action.kan, ko.action.ron, ko.action.tsumo, ko.action.riichi, ko.action.pass]
    for (const label of [...labels, ko.result.nextRound]) expect(allText).toContain(`「${label}」`)
  })

  test('그림은 세 상대 자리, 가운데 판 항목, 내 손패·버림패, 버튼 자리를 보여 준다', () => {
    const html = renderToStaticMarkup(<TableMap />)
    for (const seat of ko.table.seatNames.slice(1)) expect(html).toContain(seat)
    for (const item of [ko.table.honba, ko.table.riichiSticks, ko.table.wallRemaining, ko.table.doraIndicators]) expect(html).toContain(item)
    for (const part of [t.lessons.screen.myHand, t.lessons.screen.myPond, ko.action.pass]) expect(html).toContain(part)
  })

  test('버튼 문제는 실제 버튼 이름의 보기를 보여 주고, 퐁 1장 문제는 2장이 필요하다고 풀이한다', () => {
    const html = renderToStaticMarkup(<PageView page={questionOf('button', 'q-decline')} onAnswered={noop} />)
    for (const label of [ko.action.pon, ko.action.pass, ko.action.ron]) expect(html).toContain(`>${label}</button>`)
    expect(renderToStaticMarkup(<CallResult question={questionOf('call', 'q-pon-one')} />)).toContain(t.callWhy.needPair)
  })
})

describe('도라·선언 순서 문제', () => {
  test('도라: 표시패와 보기 패, 풀이는 엔진이 구한 도라', () => {
    const question = questionOf('dora', 'q-9s')
    const html = renderToStaticMarkup(<PageView page={question} onAnswered={noop} />)
    expect(html).toContain(t.doraPrompt)
    expect(html).toContain(t.indicator)
    expect(html.split('aria-pressed="false"').length - 1).toBe(parseKinds(question.choices).length)
  })

  test('도라 예시는 표시패 다음 패를 보여 준다(북 → 동)', () => {
    const page = LESSON_SETS[1].flatMap((lesson) => [...lesson.pages]).find((p) => p.kind === 'explain' && p.id === 'wind')
    if (page?.kind !== 'explain') throw new Error('바람패 도라 설명이 없습니다')
    expect(renderToStaticMarkup(<ExplainView page={page} />)).toContain(t.lessons.dora.is(ko.tile(parseKinds('1z')[0] ?? -1)))
  })

  test('선언 순서: 실제 버튼 이름의 보기', () => {
    const html = renderToStaticMarkup(<PageView page={questionOf('priority', 'q-priority')} onAnswered={noop} />)
    for (const label of [ko.action.chi, ko.action.pon, ko.action.ron]) expect(html).toContain(`>${label}</button>`)
  })
})

describe('울기 자리 그림', () => {
  test('치 문제는 네 자리 그림에 버린 사람(하가)을 표시한다', () => {
    const html = renderToStaticMarkup(<PageView page={questionOf('call', 'q-chi-right')} onAnswered={noop} />)
    for (const seat of ko.table.seatNames) expect(html).toContain(seat)
    expect(html).toContain(t.discarderMark)
    expect(html).toContain(t.callFrom.right)
  })

  test('하가가 버린 4만은 치할 수 없고 이유는 상가만', () => {
    expect(renderToStaticMarkup(<CallResult question={questionOf('call', 'q-chi-right')} />)).toContain(t.callWhy.chiOnlyFromLeft)
  })
})
