import type { Seat } from '../../../engine/game/types'
import { STANDARD_RULES } from '../../../engine/rules/ruleset'
import { basePoints, payments } from '../../../engine/scoring/points'

/** 리치 공탁은 1,000점봉 하나. */
export const RIICHI_DEPOSIT = 1000

/** 화료한 사람이 말하는 점수(본장 전). 론은 한 값, 자 쯔모는 「자·친」 두 값, 친 쯔모는 「모두 얼마씩」. */
export type Announcement =
  | { kind: 'ron'; points: number }
  | { kind: 'childTsumo'; child: number; dealer: number }
  | { kind: 'dealerTsumo'; each: number }

export interface WinSpec {
  dealerWin: boolean
  tsumo: boolean
  han: number
  /** 만관 이상이면 점수에 쓰이지 않아 화면에 적지 않는다. */
  fu: number
  honba: number
  /** 쯔모일 때 당신이 친인지 자인지. 론이면 버린 사람이 당신이라 의미 없다. */
  payerIsDealer: boolean
}

export type StickProblem =
  | { kind: 'riichi'; amount: number }
  | { kind: 'win'; spec: WinSpec; announcement: Announcement; limit: boolean; amount: number }

const DEALER: Seat = 0
const CHILD_WINNER: Seat = 1
const OTHER_CHILD: Seat = 2
const DISCARDER: Seat = 3

function ledgerOf(spec: WinSpec, honba: number): Record<Seat, number> {
  const winner = spec.dealerWin ? DEALER : CHILD_WINNER
  const { base } = basePoints(spec.han, spec.fu, STANDARD_RULES)
  return payments({
    base,
    isDealer: spec.dealerWin,
    isTsumo: spec.tsumo,
    winner,
    dealer: DEALER,
    discarder: spec.tsumo ? null : DISCARDER,
    honba,
    liable: null,
  })
}

function payerSeat(spec: WinSpec): Seat {
  if (!spec.tsumo) return DISCARDER
  return spec.payerIsDealer && !spec.dealerWin ? DEALER : OTHER_CHILD
}

function announcementOf(spec: WinSpec): Announcement {
  const ledger = ledgerOf(spec, 0)
  if (!spec.tsumo) return { kind: 'ron', points: -ledger[DISCARDER] }
  if (spec.dealerWin) return { kind: 'dealerTsumo', each: -ledger[OTHER_CHILD] }
  return { kind: 'childTsumo', child: -ledger[OTHER_CHILD], dealer: -ledger[DEALER] }
}

/** 낼 점수는 엔진 지불 계산(본장 포함)에서 당신 자리의 몫을 그대로 쓴다. */
export function winProblem(given: WinSpec): StickProblem {
  // 친이 쯔모하면 나머지는 모두 자라, 「당신은 친」이라는 문제는 만들지 않는다.
  const spec = { ...given, payerIsDealer: given.tsumo && !given.dealerWin && given.payerIsDealer }
  const amount = -ledgerOf(spec, spec.honba)[payerSeat(spec)]
  const limit = basePoints(spec.han, spec.fu, STANDARD_RULES).limit !== null
  return { kind: 'win', spec, announcement: announcementOf(spec), limit, amount }
}

/** 낼 점수가 처음 점봉 25,000점 안에 들고 거스름 없이 낼 수 있게 친 하네만(6판, 18,000점)까지만 낸다. */
const HANDS: readonly { han: number; fu: number }[] = [
  { han: 1, fu: 30 },
  { han: 1, fu: 40 },
  { han: 2, fu: 30 },
  { han: 2, fu: 40 },
  { han: 3, fu: 30 },
  { han: 3, fu: 40 },
  { han: 4, fu: 30 },
  { han: 5, fu: 30 },
  { han: 6, fu: 30 },
]
const MAX_HONBA = 2
/** 대여섯 문제에 한 번쯤 리치 공탁을 낸다. */
const RIICHI_CHANCE = 1 / 6

function pick<T>(items: readonly T[], rng: () => number): T {
  return items[Math.floor(rng() * items.length)] as T
}

export function randomStickProblem(rng: () => number): StickProblem {
  if (rng() < RIICHI_CHANCE) return { kind: 'riichi', amount: RIICHI_DEPOSIT }
  const hand = pick(HANDS, rng)
  return winProblem({
    ...hand,
    dealerWin: rng() < 0.5,
    tsumo: rng() < 0.5,
    honba: Math.floor(rng() * (MAX_HONBA + 1)),
    payerIsDealer: rng() < 0.5,
  })
}
