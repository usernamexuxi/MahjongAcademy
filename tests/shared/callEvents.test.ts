import { describe, expect, test } from 'vitest'
import type { RoundAction, RoundState, Seat } from '../../src/engine/game/types'
import { toPlayerView } from '../../src/engine/game/view'
import { parseKinds } from '../../src/engine/tiles/notation'
import { callBubbleLabel } from '../../src/features/table/model/callBubbles'
import { teachLines } from '../../src/features/teach/model/teachLines'
import { newCallEvents } from '../../src/shared/lib/callEvents'
import { ko } from '../../src/shared/i18n/ko'
import { act, discardKind, NO_RED_RULES, NOTEN_B, NOTEN_C, NOTEN_D, passAll, startRound } from '../engine/game/roundHelpers'

const CALL_HANDS: Record<Seat, string> = {
  0: '379m147p147s1234z',
  1: '3456m258p258s677z',
  2: '338m369p369s1155z',
  3: '1246m269p369s346z',
}

const kind = (notation: string) => parseKinds(notation)[0] ?? -1

function callBy(state: RoundState, seat: Seat, type: 'chi' | 'pon'): RoundState {
  const action = toPlayerView(state, seat).legal.find((candidate): candidate is RoundAction => candidate.type === type)
  if (action === undefined) throw new Error(`${type} 선택지가 없습니다`)
  return passAll(act(state, action))
}

describe('newCallEvents — 새로 나온 울음·리치', () => {
  const afterDiscard = discardKind(startRound({ hands: CALL_HANDS, draws: '9s', rules: NO_RED_RULES }), '3m')

  test('대면이 내가 버린 3만을 퐁하면 퐁 하나, 누구에게서 무슨 패인지까지', () => {
    const after = callBy(afterDiscard, 2, 'pon')
    expect(newCallEvents(toPlayerView(afterDiscard, 0), toPlayerView(after, 0))).toEqual([
      { type: 'pon', seat: 2, from: 0, tile: kind('3m') },
    ])
  })

  test('하가가 치하면 치, 아무 일 없으면 빈 목록', () => {
    const after = callBy(afterDiscard, 1, 'chi')
    expect(newCallEvents(toPlayerView(afterDiscard, 0), toPlayerView(after, 0))).toEqual([
      { type: 'chi', seat: 1, from: 0, tile: kind('3m') },
    ])
    expect(newCallEvents(toPlayerView(afterDiscard, 0), toPlayerView(afterDiscard, 0))).toEqual([])
  })

  test('리치 타패가 지나가면 리치', () => {
    const start = startRound({ hands: { 0: '123m456p789s23s11z', 1: NOTEN_B, 2: NOTEN_C, 3: NOTEN_D }, draws: '7z', rules: NO_RED_RULES })
    const after = passAll(discardKind(start, '7z', true))
    expect(newCallEvents(toPlayerView(start, 1), toPlayerView(after, 1))).toEqual([{ type: 'riichi', seat: 0 }])
  })
})

describe('알림 문구', () => {
  test('말풍선: 치·퐁은 그 이름, 깡 셋은 깡, 리치는 리치', () => {
    expect(callBubbleLabel({ type: 'chi', seat: 1, from: 0, tile: 0 })).toBe(ko.table.callBubble.chi)
    expect(callBubbleLabel({ type: 'pon', seat: 1, from: 0, tile: 0 })).toBe(ko.table.callBubble.pon)
    expect(callBubbleLabel({ type: 'ankan', seat: 1, tile: 0 })).toBe(ko.table.callBubble.kan)
    expect(callBubbleLabel({ type: 'daiminkan', seat: 1, from: 0, tile: 0 })).toBe(ko.table.callBubble.kan)
    expect(callBubbleLabel({ type: 'riichi', seat: 3 })).toBe(ko.table.callBubble.riichi)
  })

  test('설명 칸: 「하가(下家)가 치(吃)했어요: 상가(上家)가 버린 2만…」, 나는 「내가」, 대면은 「대면(対面)이」', () => {
    expect(teachLines({ type: 'called', event: { type: 'chi', seat: 1, from: 0, tile: kind('2m') } })).toEqual([
      `하가(下家)가 치(吃)했어요: 내가 버린 ${ko.tile(kind('2m'))} + 손패 2장 → 앞면으로 놓인 3장(슌쯔)`,
    ])
    const [pon] = teachLines({ type: 'called', event: { type: 'pon', seat: 2, from: 3, tile: kind('5z') } })
    expect(pon).toBe(`대면(対面)이 퐁(碰)했어요: 상가(上家)가 버린 ${ko.tile(kind('5z'))} + 손패 2장 → 앞면으로 놓인 같은 패 3장(커쯔)`)
    expect(teachLines({ type: 'called', event: { type: 'riichi', seat: 0 } })[0]).toMatch(/^내가 리치\(立直\)했어요/)
  })
})
