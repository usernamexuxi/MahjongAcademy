/**
 * 문제집 데이터. 패는 표기('123m55z')로, 고정 문제의 정답은 「주장(claim)」으로 적는다.
 * 화면은 주장이 아니라 엔진이 계산한 답으로 채점하고, 시험이 둘이 같은지 확인한다(설계 §8).
 */
export type Notation = string

export type Wind = 'east' | 'south' | 'west' | 'north'

/** 손 모양만으로는 알 수 없는, 화료한 순간의 사정. 역 사전의 상황 역 예시에 쓴다. */
export type SpecialWin = 'ippatsu' | 'haitei' | 'houtei' | 'rinshan' | 'chankan' | 'firstTurn'

export interface SceneMeld {
  type: 'chi' | 'pon' | 'minkan' | 'ankan'
  tiles: Notation
}

/** 화료 장면. hand 는 화료패를 뺀 닫힌 손이다. 친은 자풍이 동인 사람이다. */
export interface WinScene {
  hand: Notation
  win: Notation
  melds?: readonly SceneMeld[]
  tsumo: boolean
  riichi?: 'riichi' | 'double'
  seatWind: Wind
  roundWind: Wind
  doraIndicator?: Notation
  special?: readonly SpecialWin[]
}

export interface EfficiencyProblem {
  id: string
  /** 버리기 전의 14장. */
  hand: Notation
}

export interface FixedEfficiencyProblem extends EfficiencyProblem {
  /** 정답인 버림패 종류 전부(같은 패는 한 번). */
  claimBest: Notation
}

export interface ScoringProblem {
  id: string
  scene: WinScene
}

export interface FixedScoringProblem extends ScoringProblem {
  /** 본장·공탁을 뺀, 화료한 사람이 받는 점수. */
  claim: { han: number; fu: number; points: number }
}
