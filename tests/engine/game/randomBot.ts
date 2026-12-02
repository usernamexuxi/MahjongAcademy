import { legalActions } from '../../../src/engine/game/round'
import type { RoundAction, RoundState, Seat } from '../../../src/engine/game/types'
import { createRng } from '../../../src/engine/tiles/rng'
import { SEATS } from './roundHelpers'

export interface RandomBot {
  /** 지금 결정해야 하는 자리 하나의 행동. */
  decide(state: RoundState): RoundAction
  /** 오라스 화료중지·텐파이중지 선택. */
  chooseEnd(): boolean
}

/** 지금 행동해야 하는 자리. 선언 대기 중이면 아직 응답하지 않은 자리 중 자리 순서로 첫째. */
export function actingSeat(state: RoundState): Seat {
  if (state.phase === 'awaitDiscard') return state.turn
  const pending = state.pendingCalls
  if (state.phase !== 'awaitCall' || pending === null) throw new Error(`행동할 자리가 없는 단계입니다: ${state.phase}`)
  const seat = SEATS.find((candidate) => pending.options[candidate] !== undefined && pending.responses[candidate] === undefined)
  if (seat === undefined) throw new Error('응답할 자리가 없는데 awaitCall 입니다')
  return seat
}

/**
 * 합법 행동 중 무작위(시드 고정). 단 화료(쯔모·론)가 있으면 늘 고른다 — 아무렇게나 버리는 손이
 * 화료 기회를 대부분 흘려보내면 화료 정산·더블론·친 연장 경로가 시뮬레이션에서 거의 돌지 않는다.
 */
export function createRandomBot(seed: number): RandomBot {
  const rng = createRng(seed)
  const pick = <T>(items: readonly T[]): T => {
    const item = items[Math.floor(rng() * items.length)]
    if (item === undefined) throw new Error('고를 행동이 없습니다')
    return item
  }
  return {
    decide(state) {
      const actions = legalActions(state, actingSeat(state))
      const wins = actions.filter((action) => action.type === 'tsumo' || action.type === 'ron')
      return pick(wins.length > 0 ? wins : actions)
    },
    chooseEnd() {
      return rng() < 0.5
    },
  }
}
