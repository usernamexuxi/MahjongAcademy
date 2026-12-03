import { waitKindsOf } from '../../../engine/game/furiten'
import type { Seat } from '../../../engine/game/types'
import type { PlayerView } from '../../../engine/game/view'
import type { RuleSet } from '../../../engine/rules/ruleset'
import { isHonor, numberOf, suitOf, type Tile, type TileKind } from '../../../engine/tiles/tile'
import { handBeforeDraw, isOpen, isWaitingSize, ownMelds, scoreFromView, shantenOf } from './handState'
import type { TeachNote, WaitOutlook } from './types'

const SEAT_COUNT = 4

/** 치는 바로 앞 차례(상가)의 타패만 된다. */
function kamichaOf(seat: Seat): Seat {
  return ((seat + SEAT_COUNT - 1) % SEAT_COUNT) as Seat
}

/** 손의 두 장과 이 패로 슌쯔가 되는 짝. 무늬가 같고 숫자가 이어져야 한다. */
function runPartners(hand: readonly Tile[], kind: TileKind): [Tile, Tile][] {
  if (isHonor(kind)) return []
  const n = numberOf(kind)
  const sameSuit = (offset: number) => {
    const target = kind + offset
    const ok = n + offset >= 1 && n + offset <= 9 && suitOf(target) === suitOf(kind)
    return ok ? hand.find((tile) => tile.kind === target) : undefined
  }
  const pairs: [number, number][] = [
    [-2, -1],
    [-1, 1],
    [1, 2],
  ]
  return pairs.flatMap(([a, b]) => {
    const first = sameSuit(a)
    const second = sameSuit(b)
    return first !== undefined && second !== undefined ? [[first, second] as [Tile, Tile]] : []
  })
}

/**
 * 대면·하가가 버린 패가 내 손의 두 장과 슌쯔가 되고, 울었다면 샹텐이 줄었을 때 「치는 상가 것만」을 알린다.
 * 손에 도움이 안 되는 패까지 매번 말하면 설명이 소음이 되어 샹텐이 줄 때로 좁힌다.
 */
export function chiOnlyNotes(view: PlayerView, seat: Seat, tile: Tile): TeachNote[] {
  if (seat === view.seat || seat === kamichaOf(view.seat) || view.riichi[view.seat] !== 'none') return []
  const before = handBeforeDraw(view)
  const melds = ownMelds(view).length
  if (!isWaitingSize(before, melds)) return []
  const current = shantenOf(before, melds)
  const helps = runPartners(before, tile.kind).some(([a, b]) => {
    const rest = before.filter((candidate) => candidate.id !== a.id && candidate.id !== b.id)
    return shantenOf(rest, melds + 1) < current
  })
  return helps ? [{ type: 'chiOnlyFromKami', seat, tile: tile.kind }] : []
}

function outlookOf(view: PlayerView, rules: RuleSet, hand: readonly Tile[], kind: TileKind): WaitOutlook {
  // 대기패는 아직 손에 없는 가상의 한 장이다. 점수 계산은 kind·빨간 5 여부만 본다.
  const winTile: Tile = { id: -1, kind, red: false }
  const closed = [...hand, winTile]
  const ron = scoreFromView(view, rules, { closed, winTile, isTsumo: false }) !== null
  const tsumo = scoreFromView(view, rules, { closed, winTile, isTsumo: true }) !== null
  return { kind, ron, tsumo }
}

/** 내가 버린 직후 텐파이면 대기패와 대기패마다의 역 유무, 멘젠 노역이면 리치 권유, 이미 버린 대기패(후리텐). */
export function tenpaiNotes(view: PlayerView, rules: RuleSet): TeachNote[] {
  const hand = handBeforeDraw(view)
  const melds = ownMelds(view)
  if (!isWaitingSize(hand, melds.length)) return []
  const kinds = waitKindsOf(hand, melds)
  if (kinds.length === 0) return []
  const waits = kinds.map((kind) => outlookOf(view, rules, hand, kind))
  const closedNoRiichi = !isOpen(view) && view.riichi[view.seat] === 'none'
  const riichiHelps = closedNoRiichi && waits.some((wait) => !wait.ron)
  const discarded = new Set(view.ponds[view.seat].map((entry) => entry.tile.kind))
  return [{ type: 'tenpai', waits, riichiHelps, furiten: kinds.filter((kind) => discarded.has(kind)) }]
}
