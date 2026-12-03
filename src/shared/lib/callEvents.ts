import { SEATS } from '../../engine/game/roundSetup'
import type { Meld, Seat } from '../../engine/game/types'
import type { PlayerView } from '../../engine/game/view'
import type { TileKind } from '../../engine/tiles/tile'

/** 탁자 위에서 누구나 보는 선언: 울음(치·퐁·깡)과 리치. */
export type CallEvent =
  | { type: 'chi' | 'pon' | 'daiminkan'; seat: Seat; from: Seat; tile: TileKind }
  | { type: 'ankan' | 'kakan'; seat: Seat; tile: TileKind }
  | { type: 'riichi'; seat: Seat }

/** 울어 간 패: 울음 패 중 준 사람 버림패에 「울림」으로 남은 것. 찾지 못하면 울음의 첫 패로 둔다. */
function calledKind(view: PlayerView, meld: Meld, from: Seat): TileKind {
  const calledIds = new Set(view.ponds[from].filter((entry) => entry.called).map((entry) => entry.tile.id))
  const tile = meld.tiles.find((candidate) => calledIds.has(candidate.id)) ?? meld.tiles[0]
  if (tile === undefined) throw new Error('패가 없는 울음입니다')
  return tile.kind
}

function meldEvent(view: PlayerView, seat: Seat, meld: Meld): CallEvent | null {
  const first = meld.tiles[0]
  if (first === undefined) return null
  if (meld.type === 'ankan' || meld.type === 'kakan') return { type: meld.type, seat, tile: first.kind }
  if (meld.calledFrom === null) return null
  const type = meld.type === 'minkan' ? 'daiminkan' : meld.type
  return { type, seat, from: meld.calledFrom, tile: calledKind(view, meld, meld.calledFrom) }
}

function meldEvents(prev: PlayerView, next: PlayerView, seat: Seat): CallEvent[] {
  const before = prev.melds[seat]
  return next.melds[seat].flatMap((meld, index) => {
    const old = before[index]
    // 가깡은 새 울음이 아니라 퐁 자리의 울음이 바뀐다.
    const isNew = old === undefined || (old.type === 'pon' && meld.type === 'kakan')
    const event = isNew ? meldEvent(next, seat, meld) : null
    return event === null ? [] : [event]
  })
}

/**
 * 두 뷰 사이에 새로 나온 울음·리치. 새 국으로 넘어가 울음이 줄었으면 아무것도 돌려주지 않는다.
 * 뷰는 공개 정보만 담으므로 어느 자리의 뷰로 보아도 같은 결과다.
 */
export function newCallEvents(prev: PlayerView, next: PlayerView): CallEvent[] {
  return SEATS.flatMap((seat) => {
    if (next.melds[seat].length < prev.melds[seat].length) return []
    const riichi: CallEvent[] = prev.riichi[seat] === 'none' && next.riichi[seat] !== 'none' ? [{ type: 'riichi', seat }] : []
    return [...meldEvents(prev, next, seat), ...riichi]
  })
}
