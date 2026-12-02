import type { RoundState } from '../../../src/engine/game/types'
import { SEATS, sumOf, TOTAL_TILES } from './roundHelpers'

export const TOTAL_POINTS = 100000

/**
 * 매 행동 뒤 불변식. 어긋난 대국을 바로 찾도록 expect 대신 시드와 함께 던진다
 * (20만 번 넘게 부르므로 expect 를 쓰면 느리기도 하다).
 */
export function assertInvariants(state: RoundState, seed: number): void {
  const ids = new Set<number>()
  let count = 0
  const add = (id: number) => {
    ids.add(id)
    count++
  }
  for (const tile of [...state.wall.live, ...state.wall.dead]) add(tile.id)
  for (const seat of SEATS) {
    const player = state.players[seat]
    for (const tile of player.hand) add(tile.id)
    for (const entry of player.pond) if (!entry.called) add(entry.tile.id)
    for (const meld of player.melds) for (const tile of meld.tiles) add(tile.id)
  }
  if (count !== TOTAL_TILES || ids.size !== TOTAL_TILES) {
    throw new Error(`시드 ${seed}: 패 ${count}장, 서로 다른 id ${ids.size}개`)
  }
  const points = sumOf(state.scores) + state.riichiSticks * state.rules.riichiStick
  if (points !== TOTAL_POINTS) throw new Error(`시드 ${seed}: 점수 합 + 공탁 = ${points}`)
}
