import type { RuleSet } from '../rules/ruleset'
import { createRng } from '../tiles/rng'
import type { TileKind } from '../tiles/tile'
import { nextSeat } from './flow'
import { createRound } from './round'
import { SEATS } from './roundSetup'
import type { RoundResult, RoundState, Seat } from './types'

const EAST: TileKind = 27
const SOUTH: TileKind = 28
const ROUNDS_PER_WIND = 4
const POINTS_PER_RESULT = 1000
/** 점수는 언제나 100점 단위라 결과를 0.1 단위 정수로 셈해야 부동소수 끝수가 붙지 않는다. */
const POINTS_PER_TENTH = 100
const TENTHS = 10
const SEED_STEP = 0x9e3779b9

type RoundNumber = 1 | 2 | 3 | 4
type Rank = 1 | 2 | 3 | 4

export interface MatchState {
  rules: RuleSet
  seed: number
  roundWind: TileKind
  roundNumber: RoundNumber
  dealer: Seat
  startDealer: Seat
  honba: number
  riichiSticks: number
  /** 지금 국을 시작할 때의 점수. 국 안의 점수 변화는 round.scores 에 있다. */
  scores: Record<Seat, number>
  round: RoundState
  history: RoundResult[]
  finished: boolean
  /** 오라스 1위 친이 화료·텐파이로 연장하게 되어 그만둘지 고르기를 기다린다(chooseAgariyame). */
  awaitingAgariyame: boolean
}

export interface Standing {
  seat: Seat
  rank: Rank
  points: number
  /** (점수 − 반환점) / 1000 + 우마, 1위는 오카까지. 0.1 단위. */
  result: number
}

/** 이 길이에서 마지막 국. 남입·서입이 없어 이 국이 끝나면 대국도 끝난다(친 연장 제외). */
const LAST_ROUND: Record<RuleSet['length'], { wind: TileKind; number: RoundNumber }> = {
  single: { wind: EAST, number: 1 },
  east: { wind: EAST, number: 4 },
  south: { wind: SOUTH, number: 4 },
}

/** 국마다 다른 패산이되 같은 대국 시드면 언제나 같은 패산이어야 다시 보기가 된다. */
function roundSeed(matchSeed: number, roundIndex: number): number {
  return (matchSeed + Math.imul(roundIndex + 1, SEED_STEP)) >>> 0
}

function beginRound(match: Omit<MatchState, 'round'>): MatchState {
  const round = createRound({
    rules: match.rules,
    seed: roundSeed(match.seed, match.history.length),
    roundWind: match.roundWind,
    dealer: match.dealer,
    honba: match.honba,
    riichiSticks: match.riichiSticks,
    scores: match.scores,
  })
  return { ...match, round }
}

export function startMatch(rules: RuleSet, seed: number): MatchState {
  const startDealer = Math.floor(createRng(seed)() * SEATS.length) as Seat
  const points = rules.startPoints
  return beginRound({
    rules,
    seed,
    roundWind: EAST,
    roundNumber: 1,
    dealer: startDealer,
    startDealer,
    honba: 0,
    riichiSticks: 0,
    scores: { 0: points, 1: points, 2: points, 3: points },
    history: [],
    finished: false,
    awaitingAgariyame: false,
  })
}

/** 점수 높은 순. 동점은 처음 친부터 차례로 센 자리가 앞선다. */
function ranking(scores: Record<Seat, number>, startDealer: Seat): Seat[] {
  const fromStart = (seat: Seat) => (seat - startDealer + SEATS.length) % SEATS.length
  return [...SEATS].sort((a, b) => scores[b] - scores[a] || fromStart(a) - fromStart(b))
}

function dealerContinues(result: RoundResult, dealer: Seat): boolean {
  if (result.type === 'win') return result.wins.some((win) => win.seat === dealer)
  if (result.type === 'exhaustive') return result.tenpai.includes(dealer)
  return true
}

/** 자식 화료만 본장을 0 으로 되돌린다. 유국은 친이 넘어가도 본장이 쌓인다. */
function honbaAfter(result: RoundResult, dealerStays: boolean, honba: number): number {
  return result.type === 'win' && !dealerStays ? 0 : honba + 1
}

function rotate(match: Omit<MatchState, 'round'>): Omit<MatchState, 'round'> {
  const windEnds = match.roundNumber === ROUNDS_PER_WIND
  return {
    ...match,
    dealer: nextSeat(match.dealer),
    roundWind: windEnds ? match.roundWind + 1 : match.roundWind,
    roundNumber: windEnds ? 1 : ((match.roundNumber + 1) as RoundNumber),
  }
}

function isLastRound(match: MatchState): boolean {
  const last = LAST_ROUND[match.rules.length]
  return match.roundWind === last.wind && match.roundNumber === last.number
}

function endedResult(match: MatchState): RoundResult {
  if (match.finished) throw new Error('이미 끝난 대국입니다')
  if (match.awaitingAgariyame) throw new Error('화료중지 선택을 기다리는 중입니다')
  const result = match.round.result
  if (match.round.phase !== 'ended' || result === null) throw new Error('아직 끝나지 않은 국입니다')
  return result
}

/** 오라스에 친이 화료·텐파이로 연장하게 됐고 지금 1위면 그만둘 수 있다(KML). 도중유국은 해당하지 않는다. */
function mayStopAtAllLast(match: MatchState, result: RoundResult): boolean {
  if (!match.rules.agariyame || result.type === 'abortive') return false
  return ranking(match.round.scores, match.startDealer)[0] === match.dealer
}

type NextStep = 'finished' | 'agariyame' | 'continue'

interface Settlement {
  settled: MatchState
  dealerStays: boolean
  step: NextStep
}

/** 끝난 국을 대국에 반영하고 다음에 무엇을 할지 정한다. nextRound 와 미리 보기가 같은 판정을 쓴다. */
function settleRound(match: MatchState): Settlement {
  const result = endedResult(match)
  const dealerStays = dealerContinues(result, match.dealer)
  const settled: MatchState = {
    ...match,
    scores: { ...match.round.scores },
    riichiSticks: match.round.riichiSticks,
    honba: honbaAfter(result, dealerStays, match.honba),
    history: [...match.history, result],
  }
  const busted = match.rules.tobi && SEATS.some((seat) => settled.scores[seat] < 0)
  // 'single' 은 연장 없이 한 국만 한다.
  const lengthEnds = isLastRound(match) && (!dealerStays || match.rules.length === 'single')
  if (busted || lengthEnds) return { settled, dealerStays, step: 'finished' }
  if (isLastRound(match) && mayStopAtAllLast(match, result)) return { settled, dealerStays, step: 'agariyame' }
  return { settled, dealerStays, step: 'continue' }
}

/**
 * 끝난 국의 결과로 다음 국을 시작하거나 대국을 끝낸다. 국의 점수·공탁은 정산이 끝난 값을 그대로 옮긴다.
 * 국이 끝나지 않았거나, 대국이 끝났거나, 화료중지 선택을 기다리는 중이면 던진다.
 */
export function nextRound(match: MatchState): MatchState {
  const { settled, dealerStays, step } = settleRound(match)
  if (step === 'finished') return { ...settled, finished: true }
  if (step === 'agariyame') return { ...settled, awaitingAgariyame: true }
  return beginRound(dealerStays ? settled : rotate(settled))
}

/**
 * nextRound 를 부르면 대국이 끝나는지, 화료중지 선택을 기다리게 되는지. 국 결과 창이 버튼을 처음부터
 * 맞게 보여 주려고 쓴다. 다음 국의 패산을 만들지 않는다. 던지는 조건은 nextRound 와 같다.
 */
export function previewNextRound(match: MatchState): { finished: boolean; awaitingAgariyame: boolean } {
  const { step } = settleRound(match)
  return { finished: step === 'finished', awaitingAgariyame: step === 'agariyame' }
}

/** 화료중지·텐파이중지. end 면 대국을 끝내고, 아니면 같은 친으로 다음 국을 시작한다. */
export function chooseAgariyame(match: MatchState, end: boolean): MatchState {
  if (!match.awaitingAgariyame) throw new Error('화료중지 선택을 기다리는 중이 아닙니다')
  const decided = { ...match, awaitingAgariyame: false }
  return end ? { ...decided, finished: true } : beginRound(decided)
}

/** 최종 순위. 남은 공탁은 1위 점수에 더하고 오카는 (반환점 − 시작점) × 4 를 1위가 받는다. */
export function finalStandings(match: MatchState): Standing[] {
  const { rules } = match
  const okaTenths = (((rules.returnPoints - rules.startPoints) * SEATS.length) / POINTS_PER_RESULT) * TENTHS
  return ranking(match.scores, match.startDealer).map((seat, index) => {
    const uma = rules.uma[index]
    if (uma === undefined) throw new Error('우마가 순위 수와 맞지 않습니다')
    const first = index === 0
    const points = match.scores[seat] + (first ? match.riichiSticks * rules.riichiStick : 0)
    const tenths = (points - rules.returnPoints) / POINTS_PER_TENTH + uma * TENTHS + (first ? okaTenths : 0)
    return { seat, rank: (index + 1) as Rank, points, result: tenths / TENTHS }
  })
}
