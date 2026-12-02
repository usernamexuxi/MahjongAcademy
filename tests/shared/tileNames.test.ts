import { describe, expect, it } from 'vitest'
import type { RoundAction } from '../../src/engine/game/types'
import { ko } from '../../src/shared/i18n/ko'

const ALL_KINDS = Array.from({ length: 34 }, (_, kind) => kind)

describe('ko.tile', () => {
  it('34종 패 이름은 모두 비어 있지 않고 서로 다르다', () => {
    const names = ALL_KINDS.map((kind) => ko.tile(kind))
    for (const name of names) expect(name.trim()).not.toBe('')
    expect(new Set(names).size).toBe(ALL_KINDS.length)
  })

  it('수패는 숫자와 무늬 한자를, 자패는 한자를 함께 쓴다', () => {
    expect(ko.tile(0)).toBe('1만(一萬)')
    expect(ko.tile(13)).toBe('5통(五筒)')
    expect(ko.tile(26)).toBe('9삭(九索)')
    expect(ko.tile(27)).toBe('동(東)')
    expect(ko.tile(31)).toBe('백(白)')
    expect(ko.tile(33)).toBe('중(中)')
  })

  it('범위를 벗어난 kind 는 이름을 지어내지 않고 거부한다', () => {
    expect(() => ko.tile(34)).toThrow()
    expect(() => ko.tile(-1)).toThrow()
  })
})

describe('ko.action', () => {
  it('브리프의 7개 행동 버튼 문구가 그대로다', () => {
    expect(ko.action.chi).toBe('치(吃)')
    expect(ko.action.pon).toBe('퐁(碰)')
    expect(ko.action.kan).toBe('깡(槓)')
    expect(ko.action.riichi).toBe('리치(立直)')
    expect(ko.action.tsumo).toBe('쯔모(自摸)')
    expect(ko.action.ron).toBe('론(栄和)')
    expect(ko.action.pass).toBe('넘기기')
  })

  it('엔진의 모든 행동 종류에 비어 있지 않은 문구가 있다', () => {
    const types: RoundAction['type'][] = [
      'discard', 'tsumo', 'ron', 'pass', 'chi', 'pon', 'daiminkan', 'ankan', 'kakan', 'kyuushu',
    ]
    for (const type of types) expect(ko.action[type].trim()).not.toBe('')
  })
})
