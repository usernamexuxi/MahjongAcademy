import { describe, expect, test } from 'vitest'
import { dangerAgainst, dangerOf, threateningSeats } from '../../src/ai/danger'
import { defenseView, kindOf } from './defenseView'

/** 대면(2)이 1z·2z 다음 셋째 패로 리치했다. 나머지 버림패는 시험마다 정한다. */
function riichiAcross(tiles: string, extra: Parameters<typeof defenseView>[0] = { hand: '' }) {
  return defenseView({ ...extra, ponds: { ...extra.ponds, 2: { tiles: `1z2z${tiles}`, riichiAt: 2 } } })
}

describe('현물(現物)', () => {
  test('리치한 사람이 버린 패는 안전하다', () => {
    const view = riichiAcross('4m', { hand: '4m5p' })
    expect(dangerAgainst(view, 2, kindOf('4m'))).toEqual({ seat: 2, tier: 'safe', reasons: ['genbutsu'] })
  })

  test('리치한 뒤에 남이 버리고 그 사람이 론하지 않은 패도 안전하다', () => {
    // 대면의 리치 타패는 order 10. 상가(3)의 9p 는 order 3(리치 전), 5s 는 order 15(리치 뒤)다.
    const view = riichiAcross('4m', { hand: '9p5s', ponds: { 3: { tiles: '9p1p6s5s' } } })
    expect(dangerAgainst(view, 2, kindOf('5s'))).toMatchObject({ tier: 'safe', reasons: ['passedAfterRiichi'] })
    expect(dangerAgainst(view, 2, kindOf('9p')).tier).not.toBe('safe')
  })
})

describe('스지(筋)', () => {
  test('1·7 은 4 가 버려졌으면 스지라 조금 위험하다', () => {
    const view = riichiAcross('4m')
    expect(dangerAgainst(view, 2, kindOf('1m'))).toMatchObject({ tier: 'low', reasons: ['suji'] })
    expect(dangerAgainst(view, 2, kindOf('7m'))).toMatchObject({ tier: 'low', reasons: ['suji'] })
  })

  test('5 는 2·8 이 다 버려져야 스지이고, 한쪽만이면 반스지라 위험하다', () => {
    expect(dangerAgainst(riichiAcross('2p8p'), 2, kindOf('5p'))).toMatchObject({ tier: 'low', reasons: ['suji'] })
    expect(dangerAgainst(riichiAcross('2p'), 2, kindOf('5p'))).toMatchObject({ tier: 'mid', reasons: ['halfSuji'] })
  })
})

describe('벽(壁)', () => {
  test('7p 가 넉 장 다 보이면 8p·9p 는 양면 대기로 나올 수 없다', () => {
    const view = riichiAcross('3m', { hand: '7p', pons: { 1: ['7p7p7p'] } })
    expect(dangerAgainst(view, 2, kindOf('8p'))).toMatchObject({ tier: 'low', reasons: ['kabe'] })
    expect(dangerAgainst(view, 2, kindOf('9p'))).toMatchObject({ tier: 'low', reasons: ['kabe'] })
    expect(dangerAgainst(view, 2, kindOf('6p'))).toMatchObject({ tier: 'high', reasons: ['middle'] })
  })

  test('석 장만 보이면 벽이 아니다', () => {
    const view = riichiAcross('3m', { hand: '', pons: { 1: ['7p7p7p'] } })
    expect(dangerAgainst(view, 2, kindOf('8p'))).toMatchObject({ tier: 'mid', reasons: ['nearTerminal'] })
  })
})

describe('자패(字牌)', () => {
  // 장수는 내가 버리려는 그 한 장을 빼고 센다. 그 한 장까지 세면 넉 장째를 들고 기다리는 단기(지옥대기)를 놓친다.
  test('다른 석 장이 모두 보여도 국사무쌍이 남아 조금 위험이고, 현물보다는 위험하다', () => {
    const view = riichiAcross('1z', { hand: '1z7z', ponds: { 1: { tiles: '7z7z' }, 3: { tiles: '7z' } } })
    expect(dangerAgainst(view, 2, kindOf('7z'))).toMatchObject({ tier: 'low', reasons: ['honorKokushiOnly'] })
    expect(dangerAgainst(view, 2, kindOf('1z'))).toMatchObject({ tier: 'safe', reasons: ['genbutsu'] })
  })

  test('한 장이 남으면 단기(지옥대기)에 맞을 수 있어 조금 위험하다', () => {
    const view = riichiAcross('3m', { hand: '7z', ponds: { 1: { tiles: '7z7z' } } })
    expect(dangerAgainst(view, 2, kindOf('7z'))).toMatchObject({ tier: 'low', reasons: ['honorOneLeft'] })
  })

  test('두 장이 남으면 단기·샤보에 맞을 수 있어 위험하고, 처음 보는 자패도 위험하다', () => {
    const view = riichiAcross('3m', { hand: '7z6z', ponds: { 1: { tiles: '7z7z6z' } } })
    expect(dangerAgainst(view, 2, kindOf('7z'))).toMatchObject({ tier: 'low', reasons: ['honorOneLeft'] })
    expect(dangerAgainst(view, 2, kindOf('6z'))).toMatchObject({ tier: 'mid', reasons: ['honorTwoLeft'] })
    expect(dangerAgainst(view, 2, kindOf('5z'))).toMatchObject({ tier: 'mid', reasons: ['honorFresh'] })
  })

  test('손에 둘 들고 있으면 버리는 한 장만 빼고 나머지 한 장은 보인 것으로 센다', () => {
    const view = riichiAcross('3m', { hand: '7z7z', ponds: { 1: { tiles: '7z' } } })
    expect(dangerAgainst(view, 2, kindOf('7z'))).toMatchObject({ tier: 'low', reasons: ['honorOneLeft'] })
  })

  test('손에 없는 자패는 보이는 장수를 그대로 센다', () => {
    const view = riichiAcross('3m', { hand: '', ponds: { 1: { tiles: '7z7z7z' } } })
    expect(dangerAgainst(view, 2, kindOf('7z'))).toMatchObject({ tier: 'low', reasons: ['honorKokushiOnly'] })
  })
})

describe('근거가 없는 수패', () => {
  test('1·9 는 조금 위험, 2·8 은 위험, 3~7 은 매우 위험하다', () => {
    const view = riichiAcross('3z')
    expect(dangerAgainst(view, 2, kindOf('9s')).tier).toBe('low')
    expect(dangerAgainst(view, 2, kindOf('2s')).tier).toBe('mid')
    expect(dangerAgainst(view, 2, kindOf('5s')).tier).toBe('high')
    expect(dangerAgainst(view, 2, kindOf('3s')).tier).toBe('high')
  })
})

describe('도라(ドラ)', () => {
  test('도라와 그 옆 패는 한 단계 더 위험하다(현물은 그대로 안전)', () => {
    // 표시패 1s → 도라 2s.
    const view = riichiAcross('9s', { hand: '', doraIndicators: '1s' })
    expect(dangerAgainst(view, 2, kindOf('2s'))).toMatchObject({ tier: 'high', reasons: ['nearTerminal', 'dora'] })
    expect(dangerAgainst(view, 2, kindOf('1s'))).toMatchObject({ tier: 'mid', reasons: ['terminal', 'dora'] })
    expect(dangerAgainst(view, 2, kindOf('3s'))).toMatchObject({ tier: 'high', reasons: ['middle', 'dora'] })
    expect(dangerAgainst(view, 2, kindOf('9s')).tier).toBe('safe')
  })
})

describe('위협하는 상대와 종합 위험도', () => {
  test('리치한 상대가 없으면 위험도를 매기지 않는다', () => {
    const view = defenseView({ hand: '5m', ponds: { 1: { tiles: '1z' } } })
    expect(threateningSeats(view)).toEqual([])
    expect(dangerOf(view, kindOf('5m'))).toBeNull()
  })

  test('울음이 셋인 상대도 위협으로 본다', () => {
    const view = defenseView({ hand: '', pons: { 3: ['1z1z1z', '2z2z2z', '9m9m9m'] } })
    expect(threateningSeats(view)).toEqual([3])
  })

  test('상대가 여럿이면 가장 위험한 상대 기준이다', () => {
    const view = defenseView({
      hand: '5m',
      ponds: { 1: { tiles: '5m', riichiAt: 0 }, 2: { tiles: '1z', riichiAt: 0 } },
    })
    expect(dangerAgainst(view, 1, kindOf('5m')).tier).toBe('safe')
    expect(dangerOf(view, kindOf('5m'))).toMatchObject({ seat: 2, tier: 'high' })
  })
})
