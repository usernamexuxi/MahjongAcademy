import type { Seat } from '../game/types'
import type { RuleSet } from '../rules/ruleset'

export type LimitName = 'mangan' | 'haneman' | 'baiman' | 'sanbaiman' | 'yakuman'

export interface BasePoints {
  base: number
  limit: LimitName | null
}

export const MANGAN_BASE = 2000
export const YAKUMAN_BASE = 8000
const KAZOE_HAN = 13
const KIRIAGE_BASE = 1920

/** 판 수가 높은 쪽부터 본다. 첫 줄에 걸리면 그 한도다. */
const LIMIT_STEPS: readonly { minHan: number; base: number; limit: LimitName }[] = [
  { minHan: 11, base: 6000, limit: 'sanbaiman' },
  { minHan: 8, base: 4000, limit: 'baiman' },
  { minHan: 6, base: 3000, limit: 'haneman' },
  { minHan: 5, base: MANGAN_BASE, limit: 'mangan' },
]

const SEATS: readonly Seat[] = [0, 1, 2, 3]
const RON_MULTIPLIER_DEALER = 6
const RON_MULTIPLIER_CHILD = 4
const DEALER_SHARE = 2
const HONBA_RON = 300
const HONBA_TSUMO_EACH = 100

/** 역만이 아닌 손의 기본점. 역만 손은 8000 × 역만 수를 호출하는 쪽이 직접 쓴다. */
export function basePoints(han: number, fu: number, rules: RuleSet): BasePoints {
  if (han >= KAZOE_HAN && rules.kazoeYakuman) return { base: YAKUMAN_BASE, limit: 'yakuman' }
  const step = LIMIT_STEPS.find((candidate) => han >= candidate.minHan)
  if (step !== undefined) return { base: step.base, limit: step.limit }
  const raw = fu * 2 ** (han + 2)
  if (raw >= MANGAN_BASE || (rules.kiriageMangan && raw >= KIRIAGE_BASE)) {
    return { base: MANGAN_BASE, limit: 'mangan' }
  }
  return { base: raw, limit: null }
}

export interface PaymentInput {
  base: number
  isDealer: boolean
  isTsumo: boolean
  winner: Seat
  dealer: Seat
  discarder: Seat | null
  honba: number
  liable: Seat | null
}

function ceil100(points: number): number {
  return Math.ceil(points / 100) * 100
}

function emptyLedger(): Record<Seat, number> {
  return { 0: 0, 1: 0, 2: 0, 3: 0 }
}

function transfer(ledger: Record<Seat, number>, from: Seat, to: Seat, amount: number): void {
  ledger[from] -= amount
  ledger[to] += amount
}

/** 쯔모일 때 화료자를 뺀 각 자리가 낼 몫(본장 포함). */
function tsumoShares(p: PaymentInput): Map<Seat, number> {
  const shares = new Map<Seat, number>()
  for (const seat of SEATS) {
    if (seat === p.winner) continue
    const multiplier = p.isDealer || seat === p.dealer ? DEALER_SHARE : 1
    shares.set(seat, ceil100(p.base * multiplier) + p.honba * HONBA_TSUMO_EACH)
  }
  return shares
}

function payTsumo(p: PaymentInput, ledger: Record<Seat, number>): void {
  const shares = tsumoShares(p)
  for (const [seat, amount] of shares) {
    // 책임지불: 쯔모는 세 사람 몫을 책임자가 혼자 낸다(본장 포함).
    transfer(ledger, p.liable ?? seat, p.winner, amount)
  }
}

function payRon(p: PaymentInput, discarder: Seat, ledger: Record<Seat, number>): void {
  const total = ceil100(p.base * (p.isDealer ? RON_MULTIPLIER_DEALER : RON_MULTIPLIER_CHILD))
  const honba = p.honba * HONBA_RON
  if (p.liable === null) {
    transfer(ledger, discarder, p.winner, total + honba)
    return
  }
  // 책임지불: 론은 방총자와 책임자가 반씩, 본장은 방총자가 낸다.
  // 단순화: 책임 역만에 다른 역만이 겹쳐도 전체 점수를 같은 방식으로 나눈다.
  transfer(ledger, discarder, p.winner, total / 2 + honba)
  transfer(ledger, p.liable, p.winner, total / 2)
}

/**
 * 화료 한 건의 점수 이동. 받는 쪽 +, 내는 쪽 −, 합은 0 이다. 공탁(리치봉)은 넣지 않는다.
 * 론인데 discarder 가 없으면 예외를 던진다.
 */
export function payments(p: PaymentInput): Record<Seat, number> {
  const ledger = emptyLedger()
  if (p.isTsumo) {
    payTsumo(p, ledger)
    return ledger
  }
  if (p.discarder === null) throw new Error('론에는 방총자가 있어야 합니다')
  payRon(p, p.discarder, ledger)
  return ledger
}
