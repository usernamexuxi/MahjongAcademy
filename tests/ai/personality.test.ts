import { describe, expect, test } from 'vitest'
import { shantenOf } from '../../src/ai/eval'
import { slip } from '../../src/ai/mistake'
import { decideHuman, PERSONALITIES, seatPersonalities } from '../../src/ai/personality'
import { decideStrongest } from '../../src/ai/strongest'
import type { RoundAction } from '../../src/engine/game/types'
import type { PlayerView } from '../../src/engine/game/view'
import { createRng } from '../../src/engine/tiles/rng'
import { defenseView, discardedKind, kindOf, onOwnTurn, type DefenseSpec } from './defenseView'

/** 상가(3)가 마지막에 버린 패에 대한 응답 장면. 울 수 있는 두 장 묶음(usedNotation)을 선택지로 준다. */
function responding(spec: DefenseSpec, type: 'pon' | 'chi', usedNotation: string): PlayerView {
  const view = defenseView(spec)
  const pond = view.ponds[3]
  const target = pond[pond.length - 1]
  if (target === undefined) throw new Error('상가 버림패가 없습니다')
  const used = usedNotation.match(/\d[mpsz]/g) ?? []
  const pool = [...view.hand]
  const ids = used.map((notation) => {
    const index = pool.findIndex((tile) => tile.kind === kindOf(notation))
    const [tile] = pool.splice(index, 1)
    if (tile === undefined) throw new Error(`손에 ${notation} 가 없습니다`)
    return tile.id
  })
  const [a, b] = ids
  if (a === undefined || b === undefined) throw new Error('울 패가 두 장이 아닙니다')
  const legal: RoundAction[] = [{ seat: 0, type, tileIds: [a, b] }, { seat: 0, type: 'pass' }]
  return { ...view, callTarget: { seat: 3, tile: target.tile }, legal }
}

/** 실수 확률보다 늘 큰 값이라 습관만 본다(실수는 아래에서 따로 본다). */
const NO_SLIP = () => 0.5
const decide = (view: PlayerView, personality: (typeof PERSONALITIES)[number]) => decideHuman(view, NO_SLIP, personality)

describe('성격별 울기', () => {
  // 7z 퐁은 머리를 몸통으로 바꿀 뿐 샹텐이 그대로라 최강 AI 는 넘긴다.
  const chunPon = responding({ hand: '123m456p78s34s77z9m', ponds: { 3: { tiles: '7z' } } }, 'pon', '7z7z')

  test('울기 좋아함은 손이 나빠지지 않는 역패를 바로 퐁하고, 최강 AI·리치 좋아함은 넘긴다', () => {
    expect(decide(chunPon, 'caller').type).toBe('pon')
    expect(decideStrongest(chunPon, createRng(1)).type).toBe('pass')
    expect(decide(chunPon, 'riichiLover').type).toBe('pass')
  })

  // 34s 로 5s 를 치면 탕야오(쿠이탕) 1샹텐 → 텐파이가 된다.
  const tanyaoChi = responding({ hand: '234m567p34s66s88p6m', ponds: { 3: { tiles: '5s' } } }, 'chi', '3s4s')

  test('울기 좋아함·빠른 화료형은 탕야오가 되는 치를 하고, 수비형·최강 AI 는 역패 없이 치지 않는다', () => {
    expect(decide(tanyaoChi, 'caller').type).toBe('chi')
    expect(decide(tanyaoChi, 'speedster').type).toBe('chi')
    expect(decide(tanyaoChi, 'defender').type).toBe('pass')
    expect(decideStrongest(tanyaoChi, createRng(1)).type).toBe('pass')
  })

  test('쿠이탕이 꺼져 있으면 탕야오 치를 하지 않는다', () => {
    expect(decide({ ...tanyaoChi, kuitan: false }, 'caller').type).toBe('pass')
  })
})

describe('성격별 리치·수비', () => {
  // 9m 을 버리면 69p 양면 탕야오 텐파이 — 역이 이미 있다.
  const tanyaoTenpai = (() => {
    const view = onOwnTurn(defenseView({ hand: '234m567p345s66s78p9m' }))
    const nine = view.hand.find((tile) => tile.kind === kindOf('9m'))
    if (nine === undefined) throw new Error('9m 이 없습니다')
    return { ...view, legal: [...view.legal, { seat: 0 as const, type: 'discard' as const, tileId: nine.id, riichi: true }] }
  })()

  test('리치 좋아함은 리치하고, 빠른 화료형은 역이 있으니 다마로 둔다', () => {
    expect(decide(tanyaoTenpai, 'riichiLover')).toMatchObject({ type: 'discard', riichi: true })
    expect(decide(tanyaoTenpai, 'speedster')).toMatchObject({ type: 'discard', riichi: false })
    expect(discardedKind(tanyaoTenpai, decide(tanyaoTenpai, 'speedster'))).toBe(kindOf('9m'))
  })

  // 도라 2m 이 있는 1샹텐. 리치한 상대의 현물은 4m 뿐이다.
  const pushOrFold = onOwnTurn(
    defenseView({ hand: '234m4566p46s57m88s9s', doraIndicators: '1m', ponds: { 1: { tiles: '1z2z3z4m', riichiAt: 3 } } }),
  )

  test('수비형은 텐파이가 아니면 현물로 접고, 리치 좋아함은 맞선다', () => {
    expect(discardedKind(pushOrFold, decide(pushOrFold, 'defender'))).toBe(kindOf('4m'))
    expect(discardedKind(pushOrFold, decide(pushOrFold, 'riichiLover'))).not.toBe(kindOf('4m'))
  })
})

describe('사람다운 실수', () => {
  const view = onOwnTurn(defenseView({ hand: '123m456p78s34s77z9m1z' }))
  const best = decideStrongest(view, createRng(1))
  const meldCount = 0
  const shantenAfter = (action: RoundAction) =>
    shantenOf(
      view.hand.filter((tile) => action.type === 'discard' && tile.id !== action.tileId),
      meldCount,
    )

  test('실수가 나면 샹텐은 같은 다른 합법 타패로 바꾼다', () => {
    const slipped = slip(view, best, () => 0, 1)
    expect(view.legal).toContain(slipped)
    expect(discardedKind(view, slipped)).not.toBe(discardedKind(view, best))
    expect(shantenAfter(slipped)).toBe(shantenAfter(best))
  })

  test('확률에 걸리지 않으면, 또는 리치 선언이면 그대로 둔다', () => {
    expect(slip(view, best, () => 0.99, 0.05)).toBe(best)
    const riichi: RoundAction = { seat: 0, type: 'discard', tileId: view.hand[0]?.id ?? -1, riichi: true }
    expect(slip({ ...view, legal: [...view.legal, riichi] }, riichi, () => 0, 1)).toBe(riichi)
  })
})

describe('자리별 성격', () => {
  test('같은 시드면 같고, 네 자리 성격이 모두 다르다', () => {
    for (let seed = 1; seed <= 20; seed++) {
      const seats = seatPersonalities(seed)
      expect(seatPersonalities(seed)).toEqual(seats)
      expect(new Set(Object.values(seats)).size).toBe(PERSONALITIES.length)
    }
  })

  test('시드에 따라 자리 배치가 달라진다', () => {
    const layouts = new Set(Array.from({ length: 20 }, (_, index) => JSON.stringify(seatPersonalities(index + 1))))
    expect(layouts.size).toBeGreaterThan(1)
  })
})
