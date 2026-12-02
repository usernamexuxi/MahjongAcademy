import { MANGAN_BASE, payments } from '../scoring/points'
import { isYaochu } from '../tiles/tile'
import { isTenpai } from './furiten'
import { SEATS } from './roundSetup'
import type { PlayerState, RoundResult, RoundState, Seat, WinRecord } from './types'

export interface Settlement {
  result: RoundResult
  /** 정산을 반영한 국 종료 시점 점수. */
  scores: Record<Seat, number>
  /** 정산 뒤 탁자에 남는 공탁 수. */
  riichiSticks: number
}

function zeroDeltas(): Record<Seat, number> {
  return { 0: 0, 1: 0, 2: 0, 3: 0 }
}

function addDeltas(base: Record<Seat, number>, deltas: Record<Seat, number>): Record<Seat, number> {
  const out = { ...base }
  for (const seat of SEATS) out[seat] += deltas[seat]
  return out
}

/**
 * 화료 한 건의 정산: 점수 지불(본장 포함) + 탁자 위 공탁 전부를 화료자에게.
 * 여러 명 화료(더블론)와 책임지불은 Task 8 에서 더한다.
 */
export function settleWin(state: RoundState, win: WinRecord): Settlement {
  const deltas = payments({
    base: win.score.base,
    isDealer: win.seat === state.dealer,
    isTsumo: win.from === null,
    winner: win.seat,
    dealer: state.dealer,
    discarder: win.from,
    honba: state.honba,
    liable: null,
  })
  deltas[win.seat] += state.riichiSticks * state.rules.riichiStick
  return { result: { type: 'win', wins: [win], deltas }, scores: addDeltas(state.scores, deltas), riichiSticks: 0 }
}

/** 버림패가 전부 요구패이고 하나도 울림당하지 않았다. */
function isNagashi(player: PlayerState): boolean {
  return player.pond.length > 0 && player.pond.every((entry) => isYaochu(entry.tile.kind) && !entry.called)
}

/** 유국만관은 만관 쯔모와 같은 지불이지만 화료가 아니므로 본장은 붙지 않는다. */
function nagashiDeltas(state: RoundState, nagashi: Seat[]): Record<Seat, number> {
  let deltas = zeroDeltas()
  for (const seat of nagashi) {
    const paid = payments({
      base: MANGAN_BASE,
      isDealer: seat === state.dealer,
      isTsumo: true,
      winner: seat,
      dealer: state.dealer,
      discarder: null,
      honba: 0,
      liable: null,
    })
    deltas = addDeltas(deltas, paid)
  }
  return deltas
}

/** 노텐벌 총액을 텐파이 쪽이 나눠 받고 노텐 쪽이 나눠 낸다. 전원 텐파이·전원 노텐이면 없다. */
function notenDeltas(tenpai: Seat[], penalty: number): Record<Seat, number> {
  const deltas = zeroDeltas()
  const tenpaiCount = tenpai.length
  if (tenpaiCount === 0 || tenpaiCount === SEATS.length) return deltas
  for (const seat of SEATS) {
    deltas[seat] = tenpai.includes(seat) ? penalty / tenpaiCount : -penalty / (SEATS.length - tenpaiCount)
  }
  return deltas
}

/** 황패유국 정산. 유국만관이 있으면 노텐벌 대신 그것만 주고받는다. 공탁은 탁자에 남는다. */
export function settleExhaustive(state: RoundState): Settlement {
  const tenpai = SEATS.filter((seat) => isTenpai(state.players[seat]))
  const nagashi = state.rules.nagashiMangan ? SEATS.filter((seat) => isNagashi(state.players[seat])) : []
  const deltas = nagashi.length > 0 ? nagashiDeltas(state, nagashi) : notenDeltas(tenpai, state.rules.notenPenalty)
  return {
    result: { type: 'exhaustive', tenpai, nagashi, deltas },
    scores: addDeltas(state.scores, deltas),
    riichiSticks: state.riichiSticks,
  }
}
