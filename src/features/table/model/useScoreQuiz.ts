import { useMemo, useState } from 'react'
import type { MatchState } from '../../../engine/game/match'
import type { RoundResult, WinRecord } from '../../../engine/game/types'
import type { RuleSet } from '../../../engine/rules/ruleset'
import { quizForWin, type ScoreQuizControls } from '../../result'
import { HUMAN_SEAT } from './roundEnd'

/** 어느 국의 결과에 대해 고른 것인가를 함께 둔다. 국이 바뀌면 지난 선택은 버린다. */
export interface QuizProgress {
  result: RoundResult | null
  picked: number | null
  done: boolean
}

export type QuizStage = 'none' | 'ask' | 'answered'

const FRESH: QuizProgress = { result: null, picked: null, done: false }

/** 두 사람이 함께 론해도 맞혀 볼 것은 내 화료뿐이다. */
export function humanWinOf(result: RoundResult | null): WinRecord | null {
  if (result?.type !== 'win') return null
  return result.wins.find((win) => win.seat === HUMAN_SEAT) ?? null
}

export function quizStage(enabled: boolean, result: RoundResult | null, progress: QuizProgress): QuizStage {
  if (!enabled || humanWinOf(result) === null) return 'none'
  const current = progress.result === result ? progress : FRESH
  if (current.done) return 'none'
  return current.picked === null ? 'ask' : 'answered'
}

/** 힌트 켬일 때 내 화료의 결과 창 앞에 띄울 점수 맞혀 보기. 띄울 것이 없으면 null. */
export function useScoreQuiz(match: MatchState, rules: RuleSet, enabled: boolean): ScoreQuizControls | null {
  const [progress, setProgress] = useState<QuizProgress>(FRESH)
  const { result, dealer } = match.round
  const win = humanWinOf(result)
  const quiz = useMemo(() => (win === null ? null : quizForWin(win, dealer, rules)), [win, dealer, rules])
  const stage = quizStage(enabled, result, progress)
  if (stage === 'none' || quiz === null) return null
  const finish = () => setProgress({ result, picked: progress.picked, done: true })
  return {
    quiz,
    picked: stage === 'answered' ? progress.picked : null,
    onPick: (points) => setProgress({ result, picked: points, done: false }),
    onSkip: finish,
    onShowResult: finish,
  }
}
