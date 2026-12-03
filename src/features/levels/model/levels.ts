import { DEFAULT_CHOICE, startOptions, type MatchChoice, type MatchOptions } from '../../home'
import type { ko } from '../../../shared/i18n/ko'
import type { TutorialLevel } from '../../tutorial'

export type LevelId = keyof typeof ko.levels.items

/** 단계마다 튜토리얼과 대국 중 있는 것만 카드에 버튼으로 나온다. */
export interface Level {
  id: LevelId
  tutorial: TutorialLevel | null
  match: MatchChoice | null
}

// 빨간 5·쿠이탕은 표준 규칙 그대로 두고 대국 길이만 단계마다 늘린다(설계 §5).
const matchOf = (length: MatchChoice['length']): MatchChoice => ({ ...DEFAULT_CHOICE, length })

// 1·2단계는 처음 실제로 쳐 보는 사람이라 상대를 약하게 하고, 화료 못 하는 이유·버튼 뜻을 판 위에서 알려 준다.
const beginnerMatch: MatchChoice = { ...matchOf('single'), aiLevel: 'weak', teach: true }

// 3단계는 상대가 보통 AI 라 설명을 늘 띄우지 않고, 막힐 때만 힌트를 청하게 한다(설계 §5 「추천 버림패는 요청할 때만」).
const intermediateMatch: MatchChoice = { ...matchOf('single'), hints: true }

export const LEVELS: readonly Level[] = [
  { id: 1, tutorial: 1, match: beginnerMatch },
  { id: 2, tutorial: null, match: beginnerMatch },
  { id: 3, tutorial: null, match: intermediateMatch },
  { id: 4, tutorial: null, match: matchOf('east') },
  { id: 5, tutorial: null, match: matchOf('south') },
  { id: 6, tutorial: null, match: matchOf('south') },
]

export function levelMatchOptions(choice: MatchChoice): MatchOptions {
  return startOptions(choice)
}
