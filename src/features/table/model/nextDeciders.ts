import { SEATS } from '../../../engine/game/roundSetup'
import type { RoundState, Seat } from '../../../engine/game/types'

/** 지금 행동을 골라야 하는 자리. 선언 창에서는 아직 응답하지 않은 선언 가능 자리 전부다. */
export function nextDeciders(state: RoundState): Seat[] {
  if (state.phase === 'awaitDiscard') return [state.turn]
  if (state.phase !== 'awaitCall' || state.pendingCalls === null) return []
  const { options, responses } = state.pendingCalls
  return SEATS.filter((seat) => options[seat] !== undefined && responses[seat] === undefined)
}
