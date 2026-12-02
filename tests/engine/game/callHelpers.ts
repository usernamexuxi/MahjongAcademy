import { expect } from 'vitest'
import { legalActions } from '../../../src/engine/game/round'
import type { Meld, MeldType, RoundAction, RoundState, Seat } from '../../../src/engine/game/types'
import { parseKinds } from '../../../src/engine/tiles/notation'
import type { Tile } from '../../../src/engine/tiles/tile'
import { act, passAll, SEATS, sumOf } from './roundHelpers'

export type ActionType = RoundAction['type']

export function actionsOf(state: RoundState, seat: Seat, type: ActionType): RoundAction[] {
  return legalActions(state, seat).filter((action) => action.type === type)
}

export function firstAction(state: RoundState, seat: Seat, type: ActionType): RoundAction {
  const action = actionsOf(state, seat, type)[0]
  if (action === undefined) throw new Error(`${seat}번 자리에 ${type} 선택지가 없습니다`)
  return action
}

/** 선언 하나를 하고, 같은 타패에 응답할 나머지 자리는 넘긴다. */
export function respond(state: RoundState, seat: Seat, type: ActionType): RoundState {
  return passAll(act(state, firstAction(state, seat, type)))
}

/** 여러 자리가 같은 타패에 각자 고른 선언. 적지 않은 자리는 넘긴다. */
export function respondAll(state: RoundState, choices: Partial<Record<Seat, ActionType>>): RoundState {
  let next = state
  for (const seat of SEATS) {
    const type = choices[seat]
    if (type === undefined || next.phase !== 'awaitCall') continue
    next = act(next, firstAction(next, seat, type))
  }
  return passAll(next)
}

export function kindOf(notation: string): number {
  const kind = parseKinds(notation)[0]
  if (kind === undefined) throw new Error(`패 표기가 비었습니다: ${notation}`)
  return kind
}

export function discardKinds(state: RoundState, seat: Seat): number[] {
  const hand = state.players[seat].hand
  return actionsOf(state, seat, 'discard').map((action) => {
    if (action.type !== 'discard') throw new Error('타패가 아닙니다')
    const tile = hand.find((candidate) => candidate.id === action.tileId)
    if (tile === undefined) throw new Error('손에 없는 패를 버리는 선택지입니다')
    return tile.kind
  })
}

function takeKinds(hand: Tile[], notation: string): { taken: Tile[]; rest: Tile[] } {
  let rest = [...hand]
  const taken: Tile[] = []
  for (const kind of parseKinds(notation)) {
    const tile = rest.find((candidate) => candidate.kind === kind)
    if (tile === undefined) throw new Error(`손에 ${notation} 가 모자랍니다`)
    taken.push(tile)
    rest = rest.filter((candidate) => candidate.id !== tile.id)
  }
  return { taken, rest }
}

export interface OpenMeldSpec {
  type: MeldType
  tiles: string
  from: Seat | null
}

/**
 * 시작한 국에서 한 자리의 손 일부를 울음으로 옮긴다. 패가 자리 안에서만 옮겨지므로 136장 보존은 그대로다.
 * 울음을 여러 번 진행시키지 않고 "울음이 3개인 손" 같은 상황을 세우려고 쓴다.
 */
export function withOpenMelds(state: RoundState, seat: Seat, specs: OpenMeldSpec[]): RoundState {
  let hand = state.players[seat].hand
  const melds: Meld[] = []
  for (const spec of specs) {
    const { taken, rest } = takeKinds(hand, spec.tiles)
    melds.push({ type: spec.type, tiles: taken, calledFrom: spec.from })
    hand = rest
  }
  const player = { ...state.players[seat], hand, melds }
  return { ...state, players: { ...state.players, [seat]: player } }
}

/** 점수 + 탁자 공탁 × 1000 의 합은 국 내내 그대로다(점봉은 새로 생기거나 사라지지 않는다). */
export function expectTotalConserved(before: RoundState, after: RoundState): void {
  expect(sumOf(after.scores) + after.riichiSticks * after.rules.riichiStick).toBe(
    sumOf(before.scores) + before.riichiSticks * before.rules.riichiStick,
  )
}

/**
 * before 는 국을 끝낸 행동 바로 앞의 상태. 정산의 Σdeltas + 공탁 변화 × 1000 = 0 이고 총합도 그대로다.
 * (마지막 행동 안에서 리치가 성립하면 그 리치봉은 정산 전에 나간 것이라 expectTotalConserved 만 쓴다.)
 */
export function expectPointsConserved(before: RoundState, after: RoundState): void {
  const deltas = after.result?.deltas
  if (deltas === undefined) throw new Error('국이 끝나지 않았습니다')
  const stickChange = after.riichiSticks - before.riichiSticks
  expect(sumOf(deltas) + stickChange * after.rules.riichiStick).toBe(0)
  expectTotalConserved(before, after)
}
