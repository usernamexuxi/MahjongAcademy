import { useState } from 'react'
import type { Lesson, LessonPage } from '../content/types'
import { canGoNext, nextProgress, START_PROGRESS, type LessonProgress } from './progress'

export interface LessonProgressControls {
  progress: LessonProgress
  page: LessonPage
  total: number
  canNext: boolean
  next(): void
  markAnswered(): void
}

/** 진행은 저장하지 않는다(설계: 해금 없음). 레슨을 다시 열면 처음부터다. */
export function useLessonProgress(lesson: Lesson): LessonProgressControls {
  const [progress, setProgress] = useState<LessonProgress>(START_PROGRESS)
  const total = lesson.pages.length
  const page = lesson.pages[progress.index]
  if (page === undefined) throw new Error(`레슨 ${lesson.id} 에 ${progress.index}번 장이 없습니다`)
  return {
    progress,
    page,
    total,
    canNext: canGoNext(progress, page),
    next: () => setProgress((current) => nextProgress(current, total)),
    markAnswered: () => setProgress((current) => ({ ...current, answered: true })),
  }
}
