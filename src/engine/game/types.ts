import type { RuleSet } from '../rules/ruleset'
import type { ScoreResult } from '../scoring/evaluate'
import type { Tile, TileKind } from '../tiles/tile'
import type { Wall } from '../tiles/wall'

export type Seat = 0 | 1 | 2 | 3

export type MeldType = 'chi' | 'pon' | 'minkan' | 'ankan' | 'kakan'

export interface Meld {
  type: MeldType
  tiles: Tile[]
  /** 안깡은 남에게서 가져온 패가 없으므로 null 이다. 가깡은 원래 퐁을 준 자리 그대로다. */
  calledFrom: Seat | null
  /**
   * 깡이 확정된 순서(국 전체 1~4). 깡이 아니면 없다. 가깡은 퐁 자리에 그대로 있어 배열 순서로는
   * 넷째 깡을 알 수 없으므로 따로 둔다(스깡쯔 책임지불).
   */
  kanOrder?: number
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
  /**
   * 이 국에서 몇 번째 타패인가(0부터, 네 자리 통틀어). 자리마다 버림패가 따로 있어 배열만으로는
   * 「상대 리치 뒤에 나온 패(그 상대가 론하지 않고 넘긴 패)」를 가릴 수 없다.
   */
  order: number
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
   * 마지막으로 13(− 3×울음)장이 되었을 때의 대기 kind(자기 울음이 넉 장을 다 쓴 kind 제외).
   * 손이 바뀌는 곳(배패·타패)에서만 다시 구한다. 치·퐁·깡 뒤에는 반드시 자기 타패가 이어지고
   * 그 사이 손은 14(− 3×울음)장이라 대기를 읽는 곳이 없다.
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
  /** 손에서 낼 두 장. 빨간 5를 울음에 넣을지 손에 남길지가 갈릴 때 선택지가 둘이 된다. */
  | { type: 'pon'; tileIds: [number, number] }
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
  /** 대삼원·대사희·스깡쯔를 확정시킨 울음을 준 자리(책임지불). 없으면 null. */
  liable: Seat | null
}

export type AbortiveReason = 'kyuushu' | 'suufon' | 'suukan' | 'suucha' | 'tripleRon'

export type RoundResult =
  | { type: 'win'; wins: WinRecord[]; deltas: Record<Seat, number> }
  | { type: 'exhaustive'; tenpai: Seat[]; nagashi: Seat[]; deltas: Record<Seat, number> }
  | {
      type: 'abortive'
      reason: AbortiveReason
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

/** 가깡·안깡 선언 뒤 창깡 응답을 기다리는 동안의 깡 패. */
export interface KanClaim {
  seat: Seat
  tile: Tile
  type: 'ankan' | 'kakan'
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
  /** 이 국에서 누군가 울었다(본인 안깡 포함). 더블 리치·천화·지화·구종구패·사풍연타 판정에 쓴다. */
  callMade: boolean
  /** 치·퐁 직후 이번 타패에서 버릴 수 없는 kind(쿠이카에). 타패하면 비운다. */
  kuikae: TileKind[]
  /** 차례인 사람이 방금 쯔모한 패가 린샹패다(영상개화 판정). */
  rinshan: boolean
  /** 창깡 응답을 기다리는 깡. 창깡 론으로 끝났으면 어느 패를 빼앗겼는지 남긴다. */
  kanClaim: KanClaim | null
}
