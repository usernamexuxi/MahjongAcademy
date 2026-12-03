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
  | { type: 'dora'; dora: Notation }

export interface Example {
  tiles: Notation
  claim: ExampleClaim
}

export interface ExplainPage {
  kind: 'explain'
  id: string
  text: string
  example?: Example
  win?: WinExample
  /** 실제 대국 화면의 자리 배치 그림을 곁들인다. */
  diagram?: 'table' | 'seats'
}

/** 설명 장의 화료 장면. 화면은 엔진이 찾은 역(없으면 「화료할 수 없음」)을 함께 보여 준다. */
export interface WinExample {
  scene: WinCase
  yaku: readonly BasicYaku[]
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

/** 다른 사람이 나에게서 어느 쪽인가. 상가(上家)=왼쪽, 대면(対面)=맞은편, 하가(下家)=오른쪽. */
export type SeatDirection = 'left' | 'across' | 'right'
export type CallFrom = SeatDirection
export type CallType = 'chi' | 'pon' | 'kan'

export interface CallQuestion {
  kind: 'call'
  id: string
  hand: Notation
  tile: Notation
  from: CallFrom
  call: CallType
  claimCan: boolean
}

/** 역 레슨에서 가르치는 기본 역. 역패는 백·발·중(과 바람패)을 하나로 묶어 가르친다. */
export type BasicYaku = 'riichi' | 'menzenTsumo' | 'tanyao' | 'pinfu' | 'yakuhai' | 'iipeikou'

export interface OpenMeld {
  type: 'chi' | 'pon'
  tiles: Notation
}

/** 화료 장면. hand 는 화료패를 뺀 닫힌 손이다. 자리는 늘 동장(東場)의 남가(南家)로 둔다. */
export interface WinCase {
  hand: Notation
  melds?: readonly OpenMeld[]
  winTile: Notation
  tsumo: boolean
  riichi: boolean
}

export interface CanWinQuestion {
  kind: 'canWin'
  id: string
  win: WinCase
  claimCanWin: boolean
}

export interface PickYakuQuestion {
  kind: 'pickYaku'
  id: string
  win: WinCase
  claimYaku: readonly BasicYaku[]
}

/** 남이 버린 winTile 로 론할 수 있는지. 손은 역이 있는 멘젠 손이라 후리텐만 답을 가른다(시험이 확인). */
export interface FuritenQuestion {
  kind: 'furiten'
  id: string
  hand: Notation
  discards: Notation
  winTile: Notation
  claimCanRon: boolean
}

/** 한 판의 흐름에서 손패 장수를 묻는 때. */
export type HandMoment = 'start' | 'afterDraw' | 'afterDiscard'

export interface HandCountQuestion {
  kind: 'handCount'
  id: string
  moment: HandMoment
  choices: readonly number[]
  claim: number
}

export interface NextTurnQuestion {
  kind: 'nextTurn'
  id: string
  claim: SeatDirection
}

/** 대국 화면 버튼. 이름은 실제 화면과 같은 ko.action 문구를 쓴다. */
export type ButtonKey = 'chi' | 'pon' | 'kan' | 'ron' | 'tsumo' | 'riichi' | 'pass'
export type ButtonScene = 'declineCall' | 'winOnDiscard' | 'winOnDraw'

export interface ButtonQuestion {
  kind: 'button'
  id: string
  scene: ButtonScene
  choices: readonly ButtonKey[]
  claim: ButtonKey
}

export interface DoraQuestion {
  kind: 'dora'
  id: string
  indicator: Notation
  choices: Notation
  claim: Notation
}

export type CallButton = 'chi' | 'pon' | 'ron'

/** 한 타패에 선언이 겹쳤을 때 무엇이 먼저인지. */
export interface PriorityQuestion {
  kind: 'priority'
  id: string
  choices: readonly CallButton[]
  claim: CallButton
}

export type Question =
  | NameTileQuestion
  | PickSetQuestion
  | CompleteQuestion
  | WaitsQuestion
  | WinTypeQuestion
  | CallQuestion
  | CanWinQuestion
  | PickYakuQuestion
  | FuritenQuestion
  | HandCountQuestion
  | NextTurnQuestion
  | ButtonQuestion
  | DoraQuestion
  | PriorityQuestion

export type LessonPage = ExplainPage | Question

export interface Lesson {
  id: string
  title: string
  summary: string
  pages: readonly LessonPage[]
}
