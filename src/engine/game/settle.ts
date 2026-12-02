import type { ScoreResult } from '../scoring/evaluate'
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

/** 정산에 필요한 화료 한 건. WinRecord 도 이 모양을 만족한다. */
export interface SettledWin {
  seat: Seat
  /** 쯔모면 null. */
  from: Seat | null
  score: ScoreResult
  liable: Seat | null
}

function distanceFrom(win: SettledWin): number {
  return win.from === null ? 0 : (win.seat - win.from + SEATS.length) % SEATS.length
}

/**
 * 화료(더블론이면 둘)의 점수 이동: 각자 자기 점수를 받고(책임지불 포함), 본장과 탁자 위 공탁 전부는
 * 방총자에서 순서상 가장 가까운 화료자만 받는다(아타마하네). 화료가 없으면 예외를 던진다.
 */
export function settle(state: RoundState, wins: readonly SettledWin[]): Record<Seat, number> {
  const ordered = [...wins].sort((a, b) => distanceFrom(a) - distanceFrom(b))
  const first = ordered[0]
  if (first === undefined) throw new Error('정산할 화료가 없습니다')
  let deltas = zeroDeltas()
  for (const win of ordered) {
    const paid = payments({
      base: win.score.base,
      isDealer: win.seat === state.dealer,
      isTsumo: win.from === null,
      winner: win.seat,
      dealer: state.dealer,
      discarder: win.from,
      honba: win === first ? state.honba : 0,
      liable: win.liable,
    })
    deltas = addDeltas(deltas, paid)
  }
  deltas[first.seat] += state.riichiSticks * state.rules.riichiStick
  return deltas
}

/** 화료로 끝난 국의 정산. 공탁은 모두 화료자에게 가서 탁자는 0 이 된다. */
export function settleWins(state: RoundState, wins: WinRecord[]): Settlement {
  const deltas = settle(state, wins)
  return { result: { type: 'win', wins, deltas }, scores: addDeltas(state.scores, deltas), riichiSticks: 0 }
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
