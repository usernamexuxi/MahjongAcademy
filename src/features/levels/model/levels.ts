import { DEFAULT_CHOICE, startOptions, type MatchChoice, type MatchOptions } from '../../home'
import type { ko } from '../../../shared/i18n/ko'
import type { DrillKind } from '../../drills'
import type { TutorialLevel } from '../../tutorial'

export type LevelId = keyof typeof ko.levels.items

/** 단계마다 튜토리얼·문제집·대국 중 있는 것만 카드에 버튼으로 나온다. */
export interface Level {
  id: LevelId
  tutorial: TutorialLevel | null
  /** 이 단계 카드에서 여는 문제집. 비어 있으면 버튼이 없다. */
  drills: readonly DrillKind[]
  /** 실제 테이블 진행(자리·친 정하기, 배패, 점봉) 따라 하기. */
  procedure: boolean
  match: MatchChoice | null
}

// 빨간 5·쿠이탕은 표준 규칙 그대로 두고 대국 길이만 단계마다 늘린다(설계 §5).
const matchOf = (length: MatchChoice['length']): MatchChoice => ({ ...DEFAULT_CHOICE, length })

// 1·2단계는 처음 실제로 쳐 보는 사람이라 상대를 약하게 하고, 화료 못 하는 이유·버튼 뜻을 판 위에서 알려 준다.
const beginnerMatch: MatchChoice = { ...matchOf('single'), aiLevel: 'weak', teach: true }

// 3단계는 상대가 보통 AI 라 설명을 늘 띄우지 않고, 막힐 때만 힌트를 청하게 한다(설계 §5 「추천 버림패는 요청할 때만」).
const intermediateMatch: MatchChoice = { ...matchOf('single'), hints: true }

// 4단계는 수비를 배우는 단계라 상대가 리치에 접을 줄 아는 강한 AI 이고, 도움은 위험패 표시만 켠다(설계 §5).
const advancedMatch: MatchChoice = { ...matchOf('east'), aiLevel: 'strong', showDanger: true }

// 5단계는 점수 상황을 스스로 판단하는 단계라 최강 AI 에 도움을 모두 끈다.
const expertMatch: MatchChoice = { ...matchOf('south'), aiLevel: 'strongest' }

/** 대회처럼 선언·타패에 주는 초. 실제 판에서 머뭇거리지 않는 감을 익힐 만큼만 짧게. */
export const TOURNAMENT_TIME_LIMIT = 10

// 6단계는 사람을 상대하는 연습이라 성격·실수가 있는 AI 와, 설명 없이 반장전을 시간 제한 아래 끝까지 둔다(설계 §5).
const tournamentMatch: MatchChoice = { ...matchOf('south'), aiLevel: 'human', timeLimit: TOURNAMENT_TIME_LIMIT }

// 3단계는 손 만들기·점수, 4단계는 수비라 위험패만 따로 연다.
const LEVEL3_DRILLS: readonly DrillKind[] = ['efficiency', 'scoring', 'yaku']

export const LEVELS: readonly Level[] = [
  { id: 1, tutorial: 1, drills: [], procedure: false, match: beginnerMatch },
  { id: 2, tutorial: null, drills: [], procedure: false, match: beginnerMatch },
  { id: 3, tutorial: null, drills: LEVEL3_DRILLS, procedure: false, match: intermediateMatch },
  { id: 4, tutorial: null, drills: ['danger'], procedure: false, match: advancedMatch },
  { id: 5, tutorial: null, drills: [], procedure: false, match: expertMatch },
  { id: 6, tutorial: null, drills: [], procedure: true, match: tournamentMatch },
]

export function levelMatchOptions(choice: MatchChoice): MatchOptions {
  return startOptions(choice)
}
