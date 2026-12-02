import type { RuleSet } from '../rules/ruleset'
import type { ScoreResult } from '../scoring/evaluate'
import type { Tile, TileKind } from '../tiles/tile'
import type { Wall } from '../tiles/wall'

export type Seat = 0 | 1 | 2 | 3

export type MeldType = 'chi' | 'pon' | 'minkan' | 'ankan' | 'kakan'

export interface Meld {
  type: MeldType
  tiles: Tile[]
  /** 안깡은 남에게서 가져온 패가 없으므로 null 이다. */
  calledFrom: Seat | null
}

export type RiichiState = 'none' | 'riichi' | 'double'

export interface RoundConfig {
  rules: RuleSet
  seed: number
  roundWind: TileKind
  dealer: Seat
  honba: number
  riichiSticks: number
  scores: Record<Seat, number>
  /**
   * 테스트·튜토리얼용으로 패를 정해 둔다(parseTiles 표기). hands 는 자리마다 13장,
   * draws 는 친의 첫 쯔모부터의 순서, deadWall 은 왕패 앞쪽(영상패 4장 → 도라 표시패 → 뒷도라 …).
   * 정하지 않은 자리는 시드로 섞은 나머지 패로 채운다.
   */
  preset?: { hands: Record<Seat, string>; draws: string; deadWall?: string }
}

export interface PondEntry {
  tile: Tile
  /** 남이 울어 가져갔다. 패 자체는 그 사람의 울음에 있다. */
  called: boolean
  riichi: boolean
}

export interface FuritenState {
  /** 지금 대기패가 자기 버림패에 있다. */
  permanent: boolean
  /** 자기 타패 이후 론할 수 있는 패를 넘겼다. 다음 자기 타패에서 풀린다. */
  temporary: boolean
  /** 리치 후 론할 수 있는 패를 넘겼다. 그 국이 끝날 때까지 간다. */
  riichi: boolean
}

export interface PlayerState {
  hand: Tile[]
  melds: Meld[]
  pond: PondEntry[]
  riichi: RiichiState
  ippatsu: boolean
  furiten: FuritenState
  /**
   * 마지막으로 13(− 3×울음)장이 되었을 때의 대기 kind. 손이 바뀌는 곳(배패·타패)에서만 다시 구한다.
   * 남의 타패마다 세 자리의 대기를 새로 구하면 한 국에 수천 번의 샹텐 계산이 들어서 담아 둔다.
   */
  waits: TileKind[]
}

export type RoundAction = { seat: Seat } & (
  | { type: 'discard'; tileId: number; riichi: boolean }
  | { type: 'tsumo' }
  | { type: 'ron' }
  | { type: 'pass' }
  | { type: 'chi'; tileIds: [number, number] }
  | { type: 'pon' }
  | { type: 'daiminkan' }
  | { type: 'ankan'; kind: TileKind }
  | { type: 'kakan'; kind: TileKind }
  | { type: 'kyuushu' }
)

export interface WinRecord {
  seat: Seat
  /** 쯔모면 null. */
  from: Seat | null
  score: ScoreResult
  /** 리치한 화료자만 뒷도라를 본다. 리치가 아니면 빈 배열. */
  uraIndicators: TileKind[]
}

export type RoundResult =
  | { type: 'win'; wins: WinRecord[]; deltas: Record<Seat, number> }
  | { type: 'exhaustive'; tenpai: Seat[]; nagashi: Seat[]; deltas: Record<Seat, number> }
  | {
      type: 'abortive'
      reason: 'kyuushu' | 'suufon' | 'suukan' | 'suucha' | 'tripleRon'
      deltas: Record<Seat, 0>
    }

export interface PendingCalls {
  /** 타패 뒤 선언할 수 있는 자리와 그 선택지(pass 포함). 선택지가 없는 자리는 키가 없다. */
  options: Partial<Record<Seat, RoundAction[]>>
  responses: Partial<Record<Seat, RoundAction>>
}

export interface LastDiscard {
  seat: Seat
  tile: Tile
  /** 이 타패로 리치를 선언했다. 론당하지 않고 지나가야 성립한다. */
  riichi: RiichiState
}

export interface RoundState {
  phase: 'awaitDiscard' | 'awaitCall' | 'ended'
  turn: Seat
  players: Record<Seat, PlayerState>
  wall: Wall
  /** 차례인 사람이 방금 쯔모한 패(손에도 들어 있다). 울어서 차례를 얻었으면 null. */
  drawn: Tile | null
  lastDiscard: LastDiscard | null
  pendingCalls: PendingCalls | null
  result: RoundResult | null
  log: RoundAction[]
  rules: RuleSet
  seed: number
  roundWind: TileKind
  dealer: Seat
  honba: number
  /** 탁자 위 공탁 수. 리치가 성립하는 순간 늘고, 화료하면 0 이 된다. */
  riichiSticks: number
  /** 지금 점수. 리치봉 지불과 국 종료 정산이 반영된다. */
  scores: Record<Seat, number>
  /** 이 국에서 누군가 울었다. 더블 리치·첫 순 쯔모(천화·지화) 판정에 쓴다. */
  callMade: boolean
}
