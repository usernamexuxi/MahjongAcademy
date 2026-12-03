import { nextSeat } from '../../../engine/game/flow'
import { HAND_SIZE, SEATS } from '../../../engine/game/roundSetup'
import type { Seat } from '../../../engine/game/types'
import type { HandMoment, SeatDirection } from '../content/types'

/** 손패 장수는 엔진이 나눠 주는 장수에서 센다. 뽑으면 1장 늘고 버리면 1장 준다. */
export function handCountAt(moment: HandMoment): number {
  return moment === 'afterDraw' ? HAND_SIZE + 1 : HAND_SIZE
}

// 엔진은 자리 번호가 1 커지는 쪽을 다음 차례로 돌린다. 치를 받는 쪽(상가)이 그 반대편이라 +1 이 하가다.
const DIRECTION_BY_OFFSET: Readonly<Record<number, SeatDirection>> = { 1: 'right', 2: 'across', 3: 'left' }

/** 내(자리 0) 다음 차례가 나에게서 어느 쪽인가. */
export function nextTurnDirection(): SeatDirection {
  const me: Seat = 0
  const direction = DIRECTION_BY_OFFSET[(nextSeat(me) - me + SEATS.length) % SEATS.length]
  if (direction === undefined) throw new Error('다음 차례가 나 자신입니다')
  return direction
}
