import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, test } from 'vitest'
import { startMatch, type MatchState } from '../../../src/engine/game/match'
import type { RoundResult, RoundState } from '../../../src/engine/game/types'
import type { RoundEndControls, ScoreQuizControls } from '../../../src/features/result'
import { humanWinOf, quizStage } from '../../../src/features/table/model/useScoreQuiz'
import { RoundEndDialog } from '../../../src/features/table/ui/RoundEndDialog'
import { ko } from '../../../src/shared/i18n/ko'
import { act, ITTSU_WAIT_14P, NO_RED_RULES, NOTEN_A, NOTEN_B, NOTEN_C, NOTEN_D, playToEnd, startRound } from '../../engine/game/roundHelpers'

const noop = () => undefined
const CONTROLS: RoundEndControls = { step: 'nextRound', onProceed: noop, onChooseStop: noop, onShowStandings: noop }

function matchWith(round: RoundState): MatchState {
  return { ...startMatch({ ...NO_RED_RULES, length: 'east' }, 1), dealer: round.dealer, round }
}

function resultOf(round: RoundState): RoundResult {
  if (round.result === null) throw new Error('국이 끝나지 않았습니다')
  return round.result
}

// 내가(0) 첫 쯔모로 화료한 국과, 아무도 화료하지 않은 국.
const MY_WIN = act(
  startRound({ hands: { 0: ITTSU_WAIT_14P, 1: NOTEN_B, 2: NOTEN_C, 3: NOTEN_D }, draws: '1p', rules: NO_RED_RULES }),
  { seat: 0, type: 'tsumo' },
)
const DRAW = playToEnd(startRound({ hands: { 0: NOTEN_A, 1: NOTEN_B, 2: NOTEN_C, 3: NOTEN_D }, rules: NO_RED_RULES }))
const FRESH = { result: null, picked: null, done: false }

describe('quizStage — 점수 맞혀 보기 단계', () => {
  const result = resultOf(MY_WIN)

  test('힌트 켬이고 내가 화료한 국이면 먼저 묻는다', () => {
    expect(humanWinOf(result)?.seat).toBe(0)
    expect(quizStage(true, result, FRESH)).toBe('ask')
  })

  test('고르면 정답을 보여 주고, 풀이 보기·건너뛰기 뒤에는 결과 창으로 간다', () => {
    expect(quizStage(true, result, { result, picked: 2600, done: false })).toBe('answered')
    expect(quizStage(true, result, { result, picked: 2600, done: true })).toBe('none')
    expect(quizStage(true, result, { result, picked: null, done: true })).toBe('none')
  })

  test('지난 국에 고른 것은 새 국에 이어지지 않는다', () => {
    const old = resultOf(DRAW)
    expect(quizStage(true, result, { result: old, picked: null, done: true })).toBe('ask')
  })

  test('힌트 끔·유국·국 진행 중이면 묻지 않는다', () => {
    expect(quizStage(false, result, FRESH)).toBe('none')
    expect(quizStage(true, resultOf(DRAW), FRESH)).toBe('none')
    expect(quizStage(true, null, FRESH)).toBe('none')
  })
})

describe('RoundEndDialog — 결과 창 앞의 점수 맞혀 보기', () => {
  const QUIZ: ScoreQuizControls = {
    quiz: { answer: 48000, options: [24000, 36000, 48000, 96000] },
    picked: null,
    onPick: noop,
    onSkip: noop,
    onShowResult: noop,
  }

  test('맞혀 보기가 있으면 결과 창 대신 「몇 점일까?」를 띄운다', () => {
    const html = renderToStaticMarkup(<RoundEndDialog match={matchWith(MY_WIN)} controls={CONTROLS} teach={false} quiz={QUIZ} />)
    expect(html).toContain(ko.hint.quiz.title)
    expect(html).not.toContain(`>${ko.result.nextRound}<`)
  })

  test('맞혀 보기가 끝나면(없으면) 기존 결과 창과 풀이를 그대로 보여 준다', () => {
    const html = renderToStaticMarkup(<RoundEndDialog match={matchWith(MY_WIN)} controls={CONTROLS} teach={false} quiz={null} />)
    expect(html).not.toContain(ko.hint.quiz.title)
    expect(html).toContain(ko.result.yakuHeading)
    expect(html).toContain(`>${ko.result.nextRound}<`)
  })
})
