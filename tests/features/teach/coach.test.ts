import { describe, expect, test } from 'vitest'
import type { RoundAction } from '../../../src/engine/game/types'
import type { PlayerView } from '../../../src/engine/game/view'
import { STANDARD_RULES } from '../../../src/engine/rules/ruleset'
import { coachAdvice } from '../../../src/features/teach/model/coach'
import { stickyNotes } from '../../../src/features/teach/model/stickyNotes'
import { teachLines } from '../../../src/features/teach/model/teachLines'
import { ko } from '../../../src/shared/i18n/ko'
import { kindOf, makeView, type ViewSpec } from './viewHelpers'

/** 손의 모든 패를 버릴 수 있는 내 차례 뷰. */
function myTurn(spec: ViewSpec): PlayerView {
  const view = makeView(spec)
  const legal: RoundAction[] = view.hand.map((tile) => ({ seat: 0, type: 'discard', tileId: tile.id, riichi: false }))
  return { ...view, legal }
}

const ISOLATED_HAKU = myTurn({ hand: '123m456p789s23s11z', drawn: '5z' })

describe('coachAdvice — 버릴 패 추천', () => {
  test('짝 없는 백을 권하고, 버린 뒤 몸통 3·머리 1·텐파이, 1삭·4삭이 남은 8장', () => {
    const advice = coachAdvice(ISOLATED_HAKU)
    expect(advice).toMatchObject({ kind: kindOf('5z'), reason: 'isolatedHonor', sets: 3, pairs: 1, shanten: 0 })
    expect(advice?.incoming).toEqual([
      { kind: kindOf('1s'), remaining: 4 },
      { kind: kindOf('4s'), remaining: 4 },
    ])
    expect(advice?.tileId).toBe(ISOLATED_HAKU.drawn?.id)
  })

  test('가까운 패가 없는 수패는 「외톨이」 이유', () => {
    const advice = coachAdvice(myTurn({ hand: '234m456p678s55s6m9p', drawn: '3p' }))
    expect(advice).toMatchObject({ kind: kindOf('9p'), reason: 'isolated' })
  })

  test('쯔모로 화료할 수 있으면 버릴 패를 권하지 않는다', () => {
    // 초보가 추천을 따라 이긴 손을 버리지 않게 한다(리뷰에서 재현).
    const winning = myTurn({ hand: '123m456p789s23s11z', drawn: '4s' })
    const withTsumo: PlayerView = { ...winning, legal: [...winning.legal, { seat: 0, type: 'tsumo' }] }
    expect(coachAdvice(withTsumo)).toBeNull()
  })

  test('같은 뷰면 늘 같은 추천, 리치 중이거나 버릴 차례가 아니면 없음', () => {
    expect(coachAdvice(ISOLATED_HAKU)).toEqual(coachAdvice(ISOLATED_HAKU))
    expect(coachAdvice({ ...ISOLATED_HAKU, riichi: { ...ISOLATED_HAKU.riichi, 0: 'riichi' } })).toBeNull()
    expect(coachAdvice({ ...ISOLATED_HAKU, legal: [] })).toBeNull()
  })

  test('문장: 추천과 이유, 상태 줄, 들어오면 좋은 패', () => {
    const advice = coachAdvice(ISOLATED_HAKU)
    if (advice === null) throw new Error('추천이 없습니다')
    expect(teachLines({ type: 'coach', advice })).toEqual([
      ko.teach.coach.recommend(ko.tile(kindOf('5z')), ko.teach.coach.reasons.isolatedHonor(ko.tile(kindOf('5z')))),
      ko.teach.coach.status(3, 1, 0),
      ko.teach.coach.incoming(`${ko.tile(kindOf('1s'))}·${ko.tile(kindOf('4s'))}`, 8),
    ])
  })
})

describe('추천과 다르게 버리면', () => {
  function discard(view: PlayerView, notation: string): PlayerView {
    const tile = view.hand.find((candidate) => candidate.kind === kindOf(notation))
    if (tile === undefined) throw new Error(`손에 ${notation} 가 없습니다`)
    const hand = view.hand.filter((candidate) => candidate.id !== tile.id)
    const pond = [...view.ponds[0], { tile, called: false, riichi: false, order: view.ponds[0].length }]
    return { ...view, hand, drawn: null, legal: [], ponds: { ...view.ponds, 0: pond } }
  }

  test('2삭을 버리면 「추천과 달라요: 추천은 백」을 남기고, 백을 버리면 남기지 않는다', () => {
    const differs = stickyNotes({ prev: ISOLATED_HAKU, view: discard(ISOLATED_HAKU, '2s'), rules: STANDARD_RULES, current: [] })
    expect(differs?.[0]).toMatchObject({ type: 'coachDiffers', advice: { kind: kindOf('5z') } })
    const same = stickyNotes({ prev: ISOLATED_HAKU, view: discard(ISOLATED_HAKU, '5z'), rules: STANDARD_RULES, current: [] })
    expect(same?.some((note) => note.type === 'coachDiffers')).toBe(false)
  })
})
