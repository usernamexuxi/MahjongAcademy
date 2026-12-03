import type { Seat } from '../../../engine/game/types'
import { payments } from '../../../engine/scoring/points'

export interface WinWay {
  dealer: boolean
  tsumo: boolean
}

/** 누가 얼마를 내는지. 론이면 버린 사람 혼자, 쯔모면 친·자가 나눠 낸다. */
export type Payout =
  | { kind: 'ron'; total: number; fromDiscarder: number }
  | { kind: 'dealerTsumo'; total: number; fromEachChild: number }
  | { kind: 'childTsumo'; total: number; fromDealer: number; fromEachChild: number }

const DEALER_SEAT: Seat = 0
const CHILD_WINNER: Seat = 1
const OTHER_CHILD: Seat = 2
const DISCARDER: Seat = 3

function paidBy(ledger: Record<Seat, number>, seat: Seat): number {
  return -ledger[seat]
}

/** 본장·공탁을 뺀 이 손의 점수 이동. 엔진 지불 계산을 그대로 쓰고 몫만 골라 낸다. */
export function payoutOf(base: number, way: WinWay): Payout {
  const winner = way.dealer ? DEALER_SEAT : CHILD_WINNER
  const ledger = payments({
    base,
    isDealer: way.dealer,
    isTsumo: way.tsumo,
    winner,
    dealer: DEALER_SEAT,
    discarder: way.tsumo ? null : DISCARDER,
    honba: 0,
    liable: null,
  })
  const total = ledger[winner]
  if (!way.tsumo) return { kind: 'ron', total, fromDiscarder: paidBy(ledger, DISCARDER) }
  if (way.dealer) return { kind: 'dealerTsumo', total, fromEachChild: paidBy(ledger, OTHER_CHILD) }
  return { kind: 'childTsumo', total, fromDealer: paidBy(ledger, DEALER_SEAT), fromEachChild: paidBy(ledger, OTHER_CHILD) }
}
