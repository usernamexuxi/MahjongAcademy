import { SEATS } from '../../../engine/game/roundSetup'
import type { Seat } from '../../../engine/game/types'
import type { PlayerView } from '../../../engine/game/view'
import type { RuleSet } from '../../../engine/rules/ruleset'
import type { Tile } from '../../../engine/tiles/tile'
import { newCallEvents } from '../../../shared/lib/callEvents'
import { cantRonNotes, cantTsumoNotes } from './cantWin'
import { coachAdvice } from './coach'
import { ownMelds } from './handState'
import { chiOnlyNotes, tenpaiNotes } from './turnNotes'
import type { TeachNote } from './types'

interface DiscardEvent {
  seat: Seat
  tile: Tile
}

/** 두 뷰 사이에 새로 나온 타패. AI 행동은 하나씩 오지만 렌더가 묶여도 놓치지 않게 자리마다 늘어난 만큼 본다. */
function newDiscards(prev: PlayerView, next: PlayerView): DiscardEvent[] {
  return SEATS.flatMap((seat) => next.ponds[seat].slice(prev.ponds[seat].length).map((entry) => ({ seat, tile: entry.tile })))
}

/** 버림패가 줄거나 패산이 늘었으면 새 국이다. */
function isNewRound(prev: PlayerView, next: PlayerView): boolean {
  return next.wallRemaining > prev.wallRemaining || SEATS.some((seat) => next.ponds[seat].length < prev.ponds[seat].length)
}

function drewNow(prev: PlayerView, next: PlayerView): boolean {
  return next.drawn !== null && next.drawn.id !== prev.drawn?.id
}

function ownDrawNotes(view: PlayerView, rules: RuleSet): TeachNote[] {
  const dora: TeachNote[] = view.ponds[view.seat].length === 0 ? [{ type: 'dora' }] : []
  return [...cantTsumoNotes(view, rules), ...dora]
}

/** 내가 코치 추천과 다른(같은 효율도 아닌) 패를 버렸으면 무엇을 왜 권했는지 한 줄. 되돌리지는 않는다. */
function coachDiffers(prev: PlayerView, tile: Tile): TeachNote[] {
  const advice = coachAdvice(prev)
  if (advice === null || advice.equallyGood.includes(tile.kind)) return []
  return [{ type: 'coachDiffers', advice }]
}

function otherDiscardNotes(view: PlayerView, rules: RuleSet, event: DiscardEvent): TeachNote[] {
  const cantRon = cantRonNotes(view, rules, event.tile)
  return cantRon.length > 0 ? cantRon : chiOnlyNotes(view, event.seat, event.tile)
}

/**
 * 한 번 일어난 일에 붙는 설명(역 없음·후리텐·치는 상가만·텐파이·도라). 새 설명 목록을 돌려주거나,
 * 바꿀 일이 없으면 null(앞의 설명을 그대로 둔다). 내 쯔모·내 타패·내 울음은 언제나 설명을 갈아 끼우고,
 * 남의 타패는 할 말이 있을 때만 갈아 끼운다 — 텐파이 설명이 다음 사람의 타패에 곧바로 지워지지 않게 하려고.
 */
interface StickyInput {
  prev: PlayerView | null
  view: PlayerView
  rules: RuleSet
  /** 지금 떠 있는 설명. 남의 울음·리치 알림은 이것에 덧붙인다. */
  current: readonly TeachNote[]
}

function callNotes(prev: PlayerView, view: PlayerView): TeachNote[] {
  return newCallEvents(prev, view).map((event) => ({ type: 'called', event }))
}

export function stickyNotes({ prev, view, rules, current }: StickyInput): TeachNote[] | null {
  if (prev === null || isNewRound(prev, view)) {
    return view.drawn === null ? [{ type: 'dora' }] : ownDrawNotes(view, rules)
  }
  const events = newDiscards(prev, view)
  const notes = events.filter((event) => event.seat !== view.seat).flatMap((event) => otherDiscardNotes(view, rules, event))
  const own = events.find((event) => event.seat === view.seat)
  const discarded = own !== undefined
  if (own !== undefined) notes.push(...coachDiffers(prev, own.tile), ...tenpaiNotes(view, rules))
  const drew = drewNow(prev, view)
  if (drew) notes.push(...ownDrawNotes(view, rules))
  const called = ownMelds(view).length > ownMelds(prev).length
  const calls = callNotes(prev, view)
  if (discarded || drew || called || notes.length > 0) return [...notes, ...calls]
  // 남의 울음·리치만 있었으면 지금 설명(텐파이 등)은 남기고 앞의 알림만 새 알림으로 바꾼다.
  return calls.length > 0 ? [...current.filter((note) => note.type !== 'called'), ...calls] : null
}
