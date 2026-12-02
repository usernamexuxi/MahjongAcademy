import type { Meld, RoundState, Seat, WinRecord } from '../../../engine/game/types'
import type { Tile } from '../../../engine/tiles/tile'

export interface RevealedHand {
  /** 정렬한 닫힌 손. 화료면 화료패를 뺀 나머지다. */
  closed: Tile[]
  melds: Meld[]
}

export interface WinningHand extends RevealedHand {
  winTile: Tile
}

function sorted(tiles: readonly Tile[]): Tile[] {
  return [...tiles].sort((a, b) => a.kind - b.kind || a.id - b.id)
}

/** 국이 끝나면 손패는 공개 정보다. 텐파이 자리처럼 화료패 없이 손을 보여 줄 때 쓴다. */
export function revealedHand(round: RoundState, seat: Seat): RevealedHand {
  const player = round.players[seat]
  return { closed: sorted(player.hand), melds: player.melds }
}

function ronTile(round: RoundState): Tile {
  // 창깡이면 깡하려던 패, 아니면 마지막 타패다(엔진의 론 대상과 같은 순서).
  const tile = round.kanClaim?.tile ?? round.lastDiscard?.tile
  if (tile === undefined) throw new Error('론으로 끝난 국에 론 대상 패가 없습니다')
  return tile
}

/**
 * 화료자의 손과 화료패. 론 패는 손에 들어가지 않고, 쯔모 패는 손 끝에 있다
 * (엔진은 일반 쯔모·영상패 모두 손 끝에 붙이고, 국이 끝나면 drawn 을 비운다).
 */
export function winningHand(round: RoundState, win: WinRecord): WinningHand {
  const { hand, melds } = round.players[win.seat]
  if (win.from !== null) return { closed: sorted(hand), melds, winTile: ronTile(round) }
  const winTile = hand[hand.length - 1]
  if (winTile === undefined) throw new Error('쯔모 화료자의 손이 비었습니다')
  return { closed: sorted(hand.slice(0, -1)), melds, winTile }
}
