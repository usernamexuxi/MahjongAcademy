import type { LessonPage } from '../content/types'

export interface LessonProgress {
  index: number
  /** 지금 장의 문제에 한 번이라도 답했는지. 틀려도 풀이를 봤으면 넘어갈 수 있다. */
  answered: boolean
  finished: boolean
}

export const START_PROGRESS: LessonProgress = { index: 0, answered: false, finished: false }

export function canGoNext(progress: LessonProgress, page: LessonPage): boolean {
  return page.kind === 'explain' || progress.answered
}

export function nextProgress(progress: LessonProgress, total: number): LessonProgress {
  if (progress.index + 1 >= total) return { ...progress, finished: true }
  return { index: progress.index + 1, answered: false, finished: false }
}
