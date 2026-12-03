import { LEVEL1_LESSONS } from './lessons'
import { LEVEL2_LESSONS } from './level2Lessons'
import type { Lesson } from './types'

/** 튜토리얼이 있는 단계. 단계 선택 카드가 이 목록을 보고 「튜토리얼」 버튼을 단다. */
export type TutorialLevel = 1 | 2

export const LESSON_SETS: Readonly<Record<TutorialLevel, readonly Lesson[]>> = {
  1: LEVEL1_LESSONS,
  2: LEVEL2_LESSONS,
}

export function isTutorialLevel(level: number): level is TutorialLevel {
  return level in LESSON_SETS
}
