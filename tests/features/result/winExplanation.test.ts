import { describe, expect, test } from 'vitest'
import type { WinRecord } from '../../../src/engine/game/types'
import type { ScoreResult } from '../../../src/engine/scoring/evaluate'
import { explainWin } from '../../../src/features/result/model/winExplanation'

const NO_LIMIT: Pick<ScoreResult, 'limit' | 'yakumanCount'> = { limit: null, yakumanCount: 0 }

function ronBy(score: ScoreResult, uraIndicators: number[] = []): WinRecord {
  return { seat: 1, from: 2, score, uraIndicators, liable: null }
}

/** 자식 론 3판 40부(기본점 1280 → 5200). 리치·핑후가 아닌 평범한 손. */
const RIICHI_3HAN_40FU: ScoreResult = {
  yaku: [
    { id: 'riichi', han: 1 },
    { id: 'tanyao', han: 1 },
  ],
  dora: 1,
  uraDora: 0,
  redDora: 0,
  han: 3,
  fu: 40,
  fuItems: [
    { label: 'base', fu: 20 },
    { label: 'menzenRon', fu: 10 },
    { label: 'closedKoutsuSimple', fu: 4 },
    { label: 'waitKanchan', fu: 2 },
    { label: 'roundUp', fu: 4 },
  ],
  ...NO_LIMIT,
  base: 1280,
}

describe('explainWin — 화료 풀이', () => {
  test('역 이름과 판, 도라·뒷도라 줄을 만든다(리치면 뒷도라 0 도 보여 준다)', () => {
    const explained = explainWin(ronBy(RIICHI_3HAN_40FU, [5]), 0, 5200)
    expect(explained.rows.map((row) => [row.label, row.value])).toEqual([
      ['리치(立直)', '1판(飜)'],
      ['탕야오(断幺九)', '1판(飜)'],
      ['도라(ドラ)', '1판(飜)'],
      ['뒷도라(裏ドラ)', '0판(飜)'],
    ])
  })

  test('리치가 아니면 뒷도라 줄이 없고, 빨간 5 는 있을 때만 적는다', () => {
    const explained = explainWin(ronBy({ ...RIICHI_3HAN_40FU, redDora: 1, han: 4 }), 0, 7700)
    expect(explained.rows.map((row) => row.label)).toEqual(['리치(立直)', '탕야오(断幺九)', '도라(ドラ)', '빨간 5(赤ドラ)'])
  })

  test('도라가 0 이면 도라 줄을 내지 않고, 리치 화료자의 뒷도라 0 은 그대로 보여 준다', () => {
    const noDora: ScoreResult = { ...RIICHI_3HAN_40FU, dora: 0, han: 2 }
    expect(explainWin(ronBy(noDora), 0, 2600).rows.map((row) => row.label)).toEqual(['리치(立直)', '탕야오(断幺九)'])
    expect(explainWin(ronBy(noDora, [5]), 0, 2600).rows.map((row) => row.label)).toEqual([
      '리치(立直)',
      '탕야오(断幺九)',
      '뒷도라(裏ドラ)',
    ])
  })

  test('부는 항목별로 적고 올림을 거쳐 최종 부가 된다', () => {
    const explained = explainWin(ronBy(RIICHI_3HAN_40FU), 0, 5200)
    expect(explained.fu?.items.map((item) => [item.label, item.value])).toEqual([
      ['부저(副底)', '20부(符)'],
      ['멘젠론(門前栄和)', '10부(符)'],
      ['안커 중장패(暗刻)', '4부(符)'],
      ['간짱 대기(嵌張)', '2부(符)'],
      ['올림(切り上げ)', '4부(符)'],
    ])
    expect(explained.fu?.total).toBe('40부(符)')
  })

  test('같은 부 항목이 둘이어도 key 가 겹치지 않는다', () => {
    const twoKoutsu: ScoreResult = {
      ...RIICHI_3HAN_40FU,
      fuItems: [
        { label: 'base', fu: 20 },
        { label: 'closedKoutsuYaochu', fu: 8 },
        { label: 'closedKoutsuYaochu', fu: 8 },
        { label: 'roundUp', fu: 4 },
      ],
    }
    const keys = explainWin(ronBy(twoKoutsu), 0, 5200).fu?.items.map((item) => item.key) ?? []
    expect(new Set(keys).size).toBe(keys.length)
  })

  test('판·부 → 점수 한 줄은 화료자가 실제로 받은 점수를 쓴다', () => {
    const explained = explainWin(ronBy(RIICHI_3HAN_40FU), 0, 5200)
    expect(explained.pointsLine).toBe('3판(飜) 40부(符) → 5200점')
    expect(explained.bonusLine).toBeNull()
  })

  test('본장·공탁이 붙으면 화료 점수와 나눠 보여 준다', () => {
    const explained = explainWin(ronBy(RIICHI_3HAN_40FU), 0, 5200 + 300 + 1000)
    expect(explained.pointsLine).toBe('3판(飜) 40부(符) → 6500점')
    expect(explained.bonusLine).toBe('화료 점수 5200점 + 본장·공탁 1300점')
  })

  test('판으로 정해지는 한도(하네만)는 부 대신 한도 이름을 쓴다', () => {
    const haneman: ScoreResult = { ...RIICHI_3HAN_40FU, han: 6, dora: 4, limit: 'haneman', base: 3000 }
    const explained = explainWin(ronBy(haneman), 0, 12000)
    expect(explained.fu).toBeNull()
    expect(explained.pointsLine).toBe('6판(飜) 하네만(跳満) → 12000점')
  })

  test('4판 40부 만관은 부가 점수를 정했으니 부 풀이와 만관을 함께 쓴다', () => {
    const mangan: ScoreResult = { ...RIICHI_3HAN_40FU, han: 4, dora: 2, limit: 'mangan', base: 2000 }
    const explained = explainWin(ronBy(mangan), 0, 8000)
    expect(explained.fu?.total).toBe('40부(符)')
    expect(explained.pointsLine).toBe('4판(飜) 40부(符) 만관(満貫) → 8000점')
  })

  test('역만은 판 없이 역만 수만 적고 도라 줄을 만들지 않는다', () => {
    const double: ScoreResult = {
      yaku: [
        { id: 'daisangen', han: 13 },
        { id: 'tsuuiisou', han: 13 },
      ],
      dora: 0,
      uraDora: 0,
      redDora: 0,
      han: 0,
      fu: 40,
      fuItems: [{ label: 'base', fu: 20 }],
      limit: 'yakuman',
      yakumanCount: 2,
      base: 16000,
    }
    const explained = explainWin(ronBy(double, [5]), 0, 64000)
    expect(explained.rows.map((row) => [row.label, row.value])).toEqual([
      ['대삼원(大三元)', '역만(役満)'],
      ['자일색(字一色)', '역만(役満)'],
    ])
    expect(explained.fu).toBeNull()
    expect(explained.pointsLine).toBe('역만(役満) ×2 → 64000점')
  })

  test('헤아림 역만(13판 이상)은 판과 역만을 함께 쓴다', () => {
    const kazoe: ScoreResult = { ...RIICHI_3HAN_40FU, han: 13, dora: 11, limit: 'yakuman', yakumanCount: 1, base: 8000 }
    expect(explainWin(ronBy(kazoe), 0, 32000).pointsLine).toBe('13판(飜) 역만(役満) → 32000점')
  })
})
