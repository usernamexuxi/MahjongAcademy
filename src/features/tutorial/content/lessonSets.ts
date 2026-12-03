import { LEVEL1_LESSONS } from './lessons'
import { YAKU_LESSONS } from './level2Lessons'
import type { Lesson } from './types'

/**
 * 튜토리얼이 있는 단계. 레슨은 모두 1단계에 모으고 2단계는 설명을 들으면서 두는 대국으로 둔다
 * (사용자 결정 2026-12-03: 배우는 곳과 두는 곳을 나눈다). 역·후리텐 레슨은 1단계 끝에 이어진다.
 */
export type TutorialLevel = 1

export const LESSON_SETS: Readonly<Record<TutorialLevel, readonly Lesson[]>> = {
  1: [...LEVEL1_LESSONS, ...YAKU_LESSONS],
}

export function isTutorialLevel(level: number): level is TutorialLevel {
  return level in LESSON_SETS
}
