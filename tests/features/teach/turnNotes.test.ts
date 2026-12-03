import { describe, expect, test } from 'vitest'
import type { PlayerView } from '../../../src/engine/game/view'
import { STANDARD_RULES } from '../../../src/engine/rules/ruleset'
import { stickyNotes } from '../../../src/features/teach/model/stickyNotes'
import { chiOnlyNotes, tenpaiNotes } from '../../../src/features/teach/model/turnNotes'
import type { TeachNote } from '../../../src/features/teach/model/types'
import { kindOf, looseTile, makeView } from './viewHelpers'

/** 34m 이 있어 2m·5m 을 치면 샹텐이 줄어드는 손. */
const RUN_HAND = '34m678p234s99s157z'
const TANYAO_WAIT = '234m567p234s66s45m'

describe('치는 상가 것만', () => {
  const view = makeView({ hand: RUN_HAND })

  test('하가·대면이 버린 2만이 내 3·4만과 슌쯔가 되면 치를 못 한다고 알린다', () => {
    expect(chiOnlyNotes(view, 1, looseTile('2m'))).toEqual([{ type: 'chiOnlyFromKami', seat: 1, tile: kindOf('2m') }])
    expect(chiOnlyNotes(view, 2, looseTile('5m'))).toEqual([{ type: 'chiOnlyFromKami', seat: 2, tile: kindOf('5m') }])
  })

  test('상가의 타패(치 버튼이 뜨는 쪽)·슌쯔가 안 되는 패·리치 중에는 말하지 않는다', () => {
    expect(chiOnlyNotes(view, 3, looseTile('2m'))).toEqual([])
    expect(chiOnlyNotes(view, 1, looseTile('9m'))).toEqual([])
    expect(chiOnlyNotes(makeView({ hand: RUN_HAND, riichi: 'riichi' }), 1, looseTile('2m'))).toEqual([])
  })
})

describe('텐파이 설명', () => {
  test('탕야오 텐파이: 3만·6만 대기, 둘 다 론·쯔모 모두 역이 있다', () => {
    expect(tenpaiNotes(makeView({ hand: TANYAO_WAIT }), STANDARD_RULES)).toEqual([
      {
        type: 'tenpai',
        waits: [
          { kind: kindOf('3m'), ron: true, tsumo: true },
          { kind: kindOf('6m'), ron: true, tsumo: true },
        ],
        riichiHelps: false,
        furiten: [],
      },
    ])
  })

  test('이미 버린 대기패는 후리텐으로 적는다', () => {
    const note = tenpaiNotes(makeView({ hand: TANYAO_WAIT, ponds: { 0: '6m' } }), STANDARD_RULES)[0]
    expect(note).toMatchObject({ furiten: [kindOf('6m')] })
  })

  test('멘젠 노역 텐파이는 쯔모만 역(멘젠쯔모)이고 리치를 걸면 역이 생긴다고 권한다', () => {
    const note = tenpaiNotes(makeView({ hand: '123m789m789p46s99s' }), STANDARD_RULES)[0]
    expect(note).toEqual({ type: 'tenpai', waits: [{ kind: kindOf('5s'), ron: false, tsumo: true }], riichiHelps: true, furiten: [] })
  })

  test('운 노역 텐파이(789m 4p0p5p6p7p8p9p + 치 234s)는 5통이 와도 역이 없고 리치도 못 건다', () => {
    const view = makeView({ hand: '789m4p0p5p6p7p8p9p', melds: [{ type: 'chi', tiles: '234s', from: 3 }] })
    expect(tenpaiNotes(view, STANDARD_RULES)).toEqual([
      { type: 'tenpai', waits: [{ kind: kindOf('5p'), ron: false, tsumo: false }], riichiHelps: false, furiten: [] },
    ])
  })

  test('노텐이면 말하지 않는다', () => {
    expect(tenpaiNotes(makeView({ hand: RUN_HAND }), STANDARD_RULES)).toEqual([])
  })
})

/** prev 의 어느 자리 버림패에 한 장을 더한 뷰. */
function withDiscard(prev: PlayerView, seat: 0 | 1 | 2 | 3, notation: string): PlayerView {
  const entry = { tile: looseTile(notation, 2), called: false, riichi: false, order: prev.ponds[seat].length }
  return { ...prev, ponds: { ...prev.ponds, [seat]: [...prev.ponds[seat], entry] } }
}

describe('stickyNotes — 언제 설명을 갈아 끼우나', () => {
  const start = makeView({ hand: TANYAO_WAIT, ponds: { 0: '1z' } })

  test('처음 화면에는 도라 설명', () => {
    expect(stickyNotes({ prev: null, view: start, rules: STANDARD_RULES, current: [] })).toEqual([{ type: 'dora' }])
  })

  test('내가 버리면 텐파이 설명으로 바꾼다', () => {
    expect(stickyNotes({ prev: start, view: withDiscard(start, 0, '7z'), rules: STANDARD_RULES, current: [] })?.[0]).toMatchObject({ type: 'tenpai' })
  })

  test('남의 타패로 할 말이 없으면 null(앞의 설명 유지), 대기패인데 막혔으면 그 이유', () => {
    expect(stickyNotes({ prev: start, view: withDiscard(start, 1, '7z'), rules: STANDARD_RULES, current: [] })).toBeNull()
    expect(stickyNotes({ prev: start, view: withDiscard(start, 2, '3m'), rules: STANDARD_RULES, current: [] })).toEqual([
      { type: 'furiten', tile: kindOf('3m'), cause: { type: 'passed' } },
    ])
  })

  test('남이 리치하면 지금 설명(텐파이)을 남기고 리치 알림을 덧붙인다', () => {
    const tenpai: TeachNote = { type: 'tenpai', waits: [], riichiHelps: false, furiten: [] }
    const riichi: PlayerView = { ...start, riichi: { ...start.riichi, 2: 'riichi' } }
    expect(stickyNotes({ prev: start, view: riichi, rules: STANDARD_RULES, current: [tenpai] })).toEqual([
      tenpai,
      { type: 'called', event: { type: 'riichi', seat: 2 } },
    ])
  })

  test('내가 쯔모하면 언제나 갈아 끼운다(할 말이 없으면 비운다)', () => {
    const drawn = looseTile('7z', 1)
    const next: PlayerView = { ...start, hand: [...start.hand, drawn], drawn }
    expect(stickyNotes({ prev: start, view: next, rules: STANDARD_RULES, current: [] })).toEqual([])
  })
})
