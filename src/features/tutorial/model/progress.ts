import type { LessonPage } from '../content/types'

export interface LessonProgress {
  index: number
  /** 지금까지 가 본 가장 뒤의 장. 「이전」으로 돌아온 장은 이미 지나간 곳이라 다시 풀지 않아도 넘어갈 수 있다. */
  reached: number
  /** 지금 장의 문제에 한 번이라도 답했는지. 틀려도 풀이를 봤으면 넘어갈 수 있다. */
  answered: boolean
  finished: boolean
}

export const START_PROGRESS: LessonProgress = { index: 0, reached: 0, answered: false, finished: false }

export function canGoNext(progress: LessonProgress, page: LessonPage): boolean {
  return page.kind === 'explain' || progress.answered || progress.index < progress.reached
}

export function canGoPrev(progress: LessonProgress): boolean {
  return progress.index > 0
}

export function nextProgress(progress: LessonProgress, total: number): LessonProgress {
  if (progress.index + 1 >= total) return { ...progress, finished: true }
  const index = progress.index + 1
  return { index, reached: Math.max(progress.reached, index), answered: false, finished: false }
}

/** 돌아간 문제는 새로 푼 화면으로 보여 준다(답은 남기지 않는다). 지나간 장이라 「다음」은 그대로 열려 있다. */
export function prevProgress(progress: LessonProgress): LessonProgress {
  if (!canGoPrev(progress)) return progress
  return { ...progress, index: progress.index - 1, answered: false }
}
