import { DEFAULT_CHOICE, startOptions, type MatchChoice, type MatchOptions } from '../../home'
import type { ko } from '../../../shared/i18n/ko'

export type LevelId = keyof typeof ko.levels.items

/** 1단계는 대국이 아니라 튜토리얼로 들어간다. */
export type LevelPlay = { kind: 'tutorial' } | { kind: 'match'; choice: MatchChoice }

export interface Level {
  id: LevelId
  play: LevelPlay
}

// 빨간 5·쿠이탕은 표준 규칙 그대로 두고 대국 길이만 단계마다 늘린다(설계 §5).
const matchOf = (length: MatchChoice['length']): LevelPlay => ({ kind: 'match', choice: { ...DEFAULT_CHOICE, length } })

export const LEVELS: readonly Level[] = [
  { id: 1, play: { kind: 'tutorial' } },
  { id: 2, play: matchOf('single') },
  { id: 3, play: matchOf('single') },
  { id: 4, play: matchOf('east') },
  { id: 5, play: matchOf('south') },
  { id: 6, play: matchOf('south') },
]

export function levelMatchOptions(choice: MatchChoice): MatchOptions {
  return startOptions(choice)
}
