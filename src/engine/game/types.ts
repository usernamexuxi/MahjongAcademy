import type { Tile } from '../tiles/tile'

export type Seat = 0 | 1 | 2 | 3

export type MeldType = 'chi' | 'pon' | 'minkan' | 'ankan' | 'kakan'

export interface Meld {
  type: MeldType
  tiles: Tile[]
  /** 안깡은 남에게서 가져온 패가 없으므로 null 이다. */
  calledFrom: Seat | null
}
