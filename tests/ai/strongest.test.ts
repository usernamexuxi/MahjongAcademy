import { describe, expect, test } from 'vitest'
import { shouldFold } from '../../src/ai/defense'
import { decideStrongest, judgementFor, situationOf } from '../../src/ai/strongest'
import type { Seat } from '../../src/engine/game/types'
import type { PlayerView } from '../../src/engine/game/view'
import { createRng } from '../../src/engine/tiles/rng'
import { defenseView, discardedKind, kindOf, onOwnTurn, type DefenseSpec } from './defenseView'

const SOUTH = 28
const LEADING: Record<Seat, number> = { 0: 40000, 1: 25000, 2: 20000, 3: 15000 }
const LAST: Record<Seat, number> = { 0: 12000, 1: 25000, 2: 30000, 3: 33000 }
const riichi = { 2: { tiles: '7z', riichiAt: 0 } }

/** onOwnTurn 에 kind 를 버리며 리치하는 선택지를 더한다. */
function withRiichiOption(view: PlayerView, notation: string): PlayerView {
  const tile = view.hand.find((candidate) => candidate.kind === kindOf(notation))
  if (tile === undefined) throw new Error(`손에 ${notation} 가 없습니다`)
  return { ...view, legal: [...view.legal, { seat: 0, type: 'discard', tileId: tile.id, riichi: true }] }
}

function southLast(spec: DefenseSpec): PlayerView {
  return defenseView({ ...spec, roundWind: SOUTH, matchLength: 'south' })
}

describe('점수 상황', () => {
  test('반장전은 남장이 마지막 바람이고, 순위와 1위의 앞선 점수를 센다', () => {
    expect(situationOf(defenseView({ hand: '', scores: LEADING }))).toEqual({ late: false, rank: 1, lead: 15000 })
    expect(situationOf(southLast({ hand: '', scores: LAST }))).toEqual({ late: true, rank: 4, lead: 0 })
    expect(situationOf(defenseView({ hand: '', matchLength: 'east', scores: LAST })).late).toBe(true)
  })
})

describe('맞설지 접을지(마지막 바람)', () => {
  /** 도라(2m)가 있는 1샹텐 — 강한 AI 라면 맞선다. */
  const oneShantenDora = { hand: '123m456p78s99s245m', ponds: riichi, doraIndicators: '1m' }
  /** 2샹텐. */
  const twoShanten = { hand: '123m456p79s13p9m2z3z', ponds: riichi }

  test('크게 앞선 1위는 값 있는 1샹텐도 접는다', () => {
    const early = defenseView({ ...oneShantenDora, scores: LEADING })
    expect(shouldFold(early, judgementFor(early).defense)).toBe(false)
    const late = southLast({ ...oneShantenDora, scores: LEADING })
    expect(shouldFold(late, judgementFor(late).defense)).toBe(true)
  })

  test('4위는 2샹텐에서도 맞선다', () => {
    const early = defenseView({ ...twoShanten, scores: LAST })
    expect(shouldFold(early, judgementFor(early).defense)).toBe(true)
    const late = southLast({ ...twoShanten, scores: LAST })
    expect(shouldFold(late, judgementFor(late).defense)).toBe(false)
  })
})

describe('리치 판단', () => {
  /** 9m 을 버리면 7s 간짱 대기 텐파이. 22p 머리라 탕야오가 있다. */
  const TANYAO_KANCHAN = '234m567p345s68s22p9m'
  /** 같은 대기지만 11p 머리라 리치 말고는 역이 없다. */
  const NO_YAKU_KANCHAN = '234m567p345s68s11p9m'

  test('나쁜 대기에 탕야오가 있으면 다마로 둔다', () => {
    const view = withRiichiOption(onOwnTurn(defenseView({ hand: TANYAO_KANCHAN })), '9m')
    expect(decideStrongest(view, createRng(1))).toMatchObject({ type: 'discard', riichi: false })
    expect(discardedKind(view, decideStrongest(view, createRng(1)))).toBe(kindOf('9m'))
  })

  test('역이 없으면 나쁜 대기라도 리치한다', () => {
    const view = withRiichiOption(onOwnTurn(defenseView({ hand: NO_YAKU_KANCHAN })), '9m')
    expect(decideStrongest(view, createRng(1))).toMatchObject({ type: 'discard', riichi: true })
  })

  test('마지막 바람의 4위는 점수가 필요해 리치한다', () => {
    const view = withRiichiOption(onOwnTurn(southLast({ hand: TANYAO_KANCHAN, scores: LAST })), '9m')
    expect(decideStrongest(view, createRng(1))).toMatchObject({ type: 'discard', riichi: true })
  })
})

describe('울기', () => {
  test('도라·역패가 없는 손이면 치를 하지 않는다(뒤처진 마지막 바람만 예외)', () => {
    expect(judgementFor(defenseView({ hand: '123m456p78s99s245m' })).allowChi).toBe(false)
    expect(judgementFor(defenseView({ hand: '123m456p78s99s245m', doraIndicators: '1m' })).allowChi).toBe(true)
    expect(judgementFor(southLast({ hand: '123m456p78s99s245m', scores: LAST })).allowChi).toBe(true)
  })
})
