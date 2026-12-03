import { DEFAULT_CHOICE, startOptions, type MatchChoice, type MatchOptions } from '../../home'
import type { ko } from '../../../shared/i18n/ko'
import type { TutorialLevel } from '../../tutorial'

export type LevelId = keyof typeof ko.levels.items

/** 단계마다 튜토리얼과 대국 중 있는 것만 카드에 버튼으로 나온다. 1단계는 튜토리얼뿐이다. */
export interface Level {
  id: LevelId
  tutorial: TutorialLevel | null
  match: MatchChoice | null
}

// 빨간 5·쿠이탕은 표준 규칙 그대로 두고 대국 길이만 단계마다 늘린다(설계 §5).
const matchOf = (length: MatchChoice['length']): MatchChoice => ({ ...DEFAULT_CHOICE, length })

export const LEVELS: readonly Level[] = [
  { id: 1, tutorial: 1, match: null },
  { id: 2, tutorial: 2, match: matchOf('single') },
  { id: 3, tutorial: null, match: matchOf('single') },
  { id: 4, tutorial: null, match: matchOf('east') },
  { id: 5, tutorial: null, match: matchOf('south') },
  { id: 6, tutorial: null, match: matchOf('south') },
]

export function levelMatchOptions(choice: MatchChoice): MatchOptions {
  return startOptions(choice)
}
