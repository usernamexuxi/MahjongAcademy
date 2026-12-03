import { describe, expect, test } from 'vitest'
import { dangerMarks } from '../../../src/features/table/model/handDangers'
import { ko } from '../../../src/shared/i18n/ko'
import { defenseView, kindOf } from '../../ai/defenseView'

describe('dangerMarks', () => {
  test('리치한 상대가 없으면 표시하지 않는다', () => {
    expect(dangerMarks(defenseView({ hand: '4m5p' }))).toBeNull()
  })

  test('리치한 상대 기준으로 내 손패마다 단계와 근거를 붙인다', () => {
    const marks = dangerMarks(defenseView({ hand: '4m5p', ponds: { 1: { tiles: '4m', riichiAt: 0 } } }))
    expect(marks?.legend).toContain(ko.table.seatNames[1])
    expect(marks?.byKind.get(kindOf('4m'))).toEqual({
      tier: 'safe',
      text: `${ko.defense.tiers.safe} — ${ko.defense.reasons.genbutsu(ko.teach.subjects[1])}`,
    })
    expect(marks?.byKind.get(kindOf('5p'))?.tier).toBe('high')
  })
})
