import { isYaochu, type TileKind } from '../tiles/tile'
import { isFirstTurn } from './flow'
import { countKans, isKanMeld, MAX_KANS } from './kan'
import { SEATS } from './roundSetup'
import type { Settlement } from './settle'
import type { AbortiveReason, RoundState, Seat } from './types'

const KYUUSHU_MIN_KINDS = 9
const FIRST_WIND: TileKind = 27
const LAST_WIND: TileKind = 30
const SUUKAN_MIN_SEATS = 2

/** 구종구패: 울음 없는 자기 첫 쯔모에 요구패가 9종 이상. 선언은 선택이다(그대로 쳐도 된다). */
export function canKyuushu(state: RoundState, seat: Seat): boolean {
  if (state.phase !== 'awaitDiscard' || state.turn !== seat || state.drawn === null) return false
  if (!isFirstTurn(state, seat)) return false
  const kinds = new Set(state.players[seat].hand.map((tile) => tile.kind).filter(isYaochu))
  return kinds.size >= KYUUSHU_MIN_KINDS
}

/** 두 명 이상이 합계 4깡을 했다. 한 명이 4깡이면 스깡쯔 기회라 유국하지 않는다. */
export function isSuukanPending(state: RoundState): boolean {
  const makers = SEATS.filter((seat) => state.players[seat].melds.some(isKanMeld))
  return countKans(state) >= MAX_KANS && makers.length >= SUUKAN_MIN_SEATS
}

function isSuufon(state: RoundState): boolean {
  if (state.callMade) return false
  const firsts = SEATS.map((seat) => state.players[seat].pond)
  if (!firsts.every((pond) => pond.length === 1)) return false
  const kinds = new Set(firsts.map((pond) => pond[0]?.tile.kind))
  const [kind] = [...kinds]
  return kinds.size === 1 && kind !== undefined && kind >= FIRST_WIND && kind <= LAST_WIND
}

/**
 * 론 없이 타패가 지나간 직후(리치 성립 뒤) 걸리는 도중유국.
 * 사가리치 → 사풍연타 → 사깡유국 순으로 보며, 없으면 null.
 */
export function abortiveAfterPass(state: RoundState): AbortiveReason | null {
  if (SEATS.every((seat) => state.players[seat].riichi !== 'none')) return 'suucha'
  if (isSuufon(state)) return 'suufon'
  if (isSuukanPending(state)) return 'suukan'
  return null
}

/** 도중유국은 점수를 주고받지 않고 공탁도 탁자에 남는다. 친 연장·본장 +1 은 대국 쪽이 정한다. */
export function settleAbortive(state: RoundState, reason: AbortiveReason): Settlement {
  return {
    result: { type: 'abortive', reason, deltas: { 0: 0, 1: 0, 2: 0, 3: 0 } },
    scores: { ...state.scores },
    riichiSticks: state.riichiSticks,
  }
}
