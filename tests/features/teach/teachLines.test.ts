import { describe, expect, test } from 'vitest'
import { STANDARD_RULES } from '../../../src/engine/rules/ruleset'
import { cantTsumoNotes } from '../../../src/features/teach/model/cantWin'
import { teachLines } from '../../../src/features/teach/model/teachLines'
import { ko } from '../../../src/shared/i18n/ko'
import { kindOf, makeView } from './viewHelpers'

describe('teachLines — 화면에 적는 문장', () => {
  test('치 넷 + 44p 쯔모: 요점, 이유 셋, 울음 조언', () => {
    const view = makeView({
      hand: '4p',
      drawn: '4p',
      melds: [
        { type: 'chi', tiles: '567m', from: 3 },
        { type: 'chi', tiles: '678s', from: 3 },
        { type: 'chi', tiles: '123s', from: 3 },
        { type: 'chi', tiles: '567p', from: 3 },
      ],
    })
    const [note] = cantTsumoNotes(view, STANDARD_RULES)
    if (note === undefined) throw new Error('설명이 없습니다')
    expect(teachLines(note)).toEqual([
      ko.teach.noYaku.tsumo(ko.tile(kindOf('4p'))),
      ko.teach.noYaku.openHand,
      ko.teach.noYaku.yaochu(ko.tile(kindOf('1s'))),
      ko.teach.noYaku.noYakuhai,
      ko.teach.noYaku.tipOpen,
    ])
  })

  test('치 설명은 「상가가 버린 4만 + 내 3만·5만 → 3·4·5만」 꼴이다', () => {
    const [line] = teachLines({ type: 'option', option: { type: 'chi', from: 3, called: kindOf('4m'), own: [kindOf('3m'), kindOf('5m')] } })
    expect(line).toBe(`치(吃): 상가(上家)가 버린 ${ko.tile(kindOf('4m'))} + 내 ${ko.tile(kindOf('3m'))}·${ko.tile(kindOf('5m'))} → 3·4·5만`)
  })

  test('치는 상가 것만: 대면은 「대면(対面)이 버린 것」으로 조사를 맞춘다', () => {
    const [line] = teachLines({ type: 'chiOnlyFromKami', seat: 2, tile: kindOf('7s') })
    expect(line).toContain('대면(対面)이 버린 것이라 치를 못 해요')
  })

  test('울면 역이 없어지는 경고와 후리텐(버린 패) 문장', () => {
    const chi = { type: 'chi' as const, from: 3 as const, called: kindOf('1s'), own: [kindOf('2s'), kindOf('3s')] as [number, number] }
    expect(teachLines({ type: 'callLosesYaku', option: chi })).toEqual([ko.teach.callLosesYaku(`${ko.action.chi} 1·2·3삭`)])
    const [furiten] = teachLines({ type: 'furiten', tile: kindOf('3m'), cause: { type: 'discarded', kinds: [kindOf('6m')] } })
    expect(furiten).toContain(ko.tile(kindOf('6m')))
    expect(furiten).toContain('쯔모로는 화료할 수 있어요')
  })
})
