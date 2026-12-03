import { describe, expect, test } from 'vitest'
import type { RoundAction } from '../../../src/engine/game/types'
import type { PlayerView } from '../../../src/engine/game/view'
import { coachAdvice } from '../../../src/features/teach/model/coach'
import { hintFor } from '../../../src/features/teach/model/useHint'
import { makeView, type ViewSpec } from './viewHelpers'

function myTurn(spec: ViewSpec): PlayerView {
  const view = makeView(spec)
  const legal: RoundAction[] = view.hand.map((tile) => ({ seat: 0, type: 'discard', tileId: tile.id, riichi: false }))
  return { ...view, legal }
}

const TURN = myTurn({ hand: '123m456p789s23s11z', drawn: '5z' })

describe('hintFor — 힌트 보이기 규칙', () => {
  test('내 버릴 차례엔 힌트 버튼만 있고, 누르기 전에는 추천을 보여 주지 않는다', () => {
    const hint = hintFor(coachAdvice(TURN), null, TURN)
    expect(hint).toMatchObject({ available: true, shown: false, notes: [], recommendedId: null })
  })

  test('누른 그 차례(같은 뷰)에는 코치 추천과 강조할 패를 보여 준다', () => {
    const advice = coachAdvice(TURN)
    const hint = hintFor(advice, TURN, TURN)
    expect(hint.shown).toBe(true)
    expect(hint.notes).toEqual([{ type: 'coach', advice }])
    expect(hint.recommendedId).toBe(TURN.drawn?.id)
  })

  test('행동해서 뷰가 바뀌면 누른 힌트는 사라진다', () => {
    const next = myTurn({ hand: '123m456p789s23s11z', drawn: '6z' })
    const hint = hintFor(coachAdvice(next), TURN, next)
    expect(hint).toMatchObject({ available: true, shown: false, notes: [], recommendedId: null })
  })

  test('추천할 것이 없으면(남의 차례·울기 선택·리치 중) 버튼도 없다', () => {
    const waiting = makeView({ hand: '123m456p789s23s11z' })
    expect(hintFor(coachAdvice(waiting), waiting, waiting)).toMatchObject({ available: false, shown: false, notes: [] })
  })
})
