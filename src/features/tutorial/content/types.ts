/**
 * 레슨 데이터. 패는 표기('123m55z')로, 정답은 「주장(claim)」으로 적는다.
 * 화면은 주장이 아니라 엔진이 계산한 답으로 판정하고, 시험이 둘이 같은지 확인한다(설계 §8).
 */
export type Notation = string

export type SetClaim = 'shuntsu' | 'koutsu' | 'none'
export type WinSource = 'draw' | 'discard'
export type WinType = 'tsumo' | 'ron'

/** 설명 장에 곁들이는 예시 패. 주장이 있으면 화면이 엔진 결과(몸통 종류·나눈 모양·대기패)를 함께 보여 준다. */
export type ExampleClaim =
  | { type: 'tiles' }
  | { type: 'set'; set: SetClaim }
  | { type: 'complete' }
  | { type: 'waits'; waits: Notation }

export interface Example {
  tiles: Notation
  claim: ExampleClaim
}

export interface ExplainPage {
  kind: 'explain'
  id: string
  text: string
  example?: Example
}

export interface NameTileQuestion {
  kind: 'nameTile'
  id: string
  tile: Notation
  choices: Notation
}

export interface PickSetQuestion {
  kind: 'pickSet'
  id: string
  hand: Notation
  /** 손에서 고를 수 있는 몸통 전부(같은 패 묶음은 한 번만). */
  claimSets: readonly Notation[]
}

export interface CompleteQuestion {
  kind: 'complete'
  id: string
  hand: Notation
  claimComplete: boolean
  /** 완성이 아닐 때 이유. 완성이면 엔진이 나눈 모양을 보여 주므로 없다. */
  why?: string
}

export interface WaitsQuestion {
  kind: 'waits'
  id: string
  hand: Notation
  /** 고를 수 있는 패. 대기패는 전부 이 안에 있어야 한다. */
  choices: Notation
  claimWaits: Notation
  why: string
}

export interface WinTypeQuestion {
  kind: 'winType'
  id: string
  hand: Notation
  winTile: Notation
  source: WinSource
  claim: WinType
}

export type Question = NameTileQuestion | PickSetQuestion | CompleteQuestion | WaitsQuestion | WinTypeQuestion

export type LessonPage = ExplainPage | Question

export interface Lesson {
  id: string
  title: string
  summary: string
  pages: readonly LessonPage[]
}
