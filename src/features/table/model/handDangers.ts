import { dangerOf, threateningSeats, type Danger, type DangerTier } from '../../../ai/danger'
import type { Seat } from '../../../engine/game/types'
import type { PlayerView } from '../../../engine/game/view'
import type { TileKind } from '../../../engine/tiles/tile'
import { ko } from '../../../shared/i18n/ko'

export interface DangerMark {
  tier: DangerTier
  /** 「조금 위험 — 스지(筋): 대면(対面)이 버린 패와 …」 한 줄. */
  text: string
}

/** 위험패 표시: 범례 한 줄과 내 손패 kind 별 표지. */
export interface DangerMarks {
  legend: string
  byKind: ReadonlyMap<TileKind, DangerMark>
}

function relativeSeat(view: PlayerView, seat: Seat): Seat {
  return ((seat - view.seat + 4) % 4) as Seat
}

function markOf(view: PlayerView, danger: Danger): DangerMark {
  const who = ko.teach.subjects[relativeSeat(view, danger.seat)]
  const reasons = danger.reasons.map((reason) => ko.defense.reasons[reason](who)).join(' · ')
  return { tier: danger.tier, text: `${ko.defense.tiers[danger.tier]} — ${reasons}` }
}

/** 리치·울음 셋인 상대가 있을 때만 만든다. 없으면 null(표시하지 않는다). */
export function dangerMarks(view: PlayerView): DangerMarks | null {
  const seats = threateningSeats(view)
  if (seats.length === 0) return null
  const byKind = new Map<TileKind, DangerMark>()
  for (const tile of view.hand) {
    const danger = dangerOf(view, tile.kind)
    if (danger !== null) byKind.set(tile.kind, markOf(view, danger))
  }
  const names = seats.map((seat) => ko.table.seatNames[relativeSeat(view, seat)]).join('·')
  return { legend: ko.defense.legend(names), byKind }
}
