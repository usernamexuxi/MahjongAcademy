import type { Seat, WinRecord } from '../../../engine/game/types'
import type { RuleSet } from '../../../engine/rules/ruleset'
import type { ScoreResult } from '../../../engine/scoring/evaluate'
import { basePoints, payments, YAKUMAN_BASE } from '../../../engine/scoring/points'

/** 점수 맞혀 보기에 필요한 화료 정보. 판·부·기본점은 엔진 ScoreResult 그대로다. */
export interface QuizHand extends Pick<ScoreResult, 'han' | 'fu' | 'limit' | 'yakumanCount' | 'base'> {
  isDealer: boolean
  isTsumo: boolean
  rules: RuleSet
}

export interface ScoreQuiz {
  /** 본장·공탁을 뺀, 이 손으로 받는 점수. */
  answer: number
  /** 정답 포함 4개, 오름차순, 서로 다르다. */
  options: number[]
}

const OPTION_COUNT = 4
const FU_STEPS: readonly number[] = [20, 25, 30, 40, 50, 60, 70, 80, 90, 100, 110]
const MIN_HAN = 1
const MAX_HAN = 13
const SANBAIMAN_BASE = 6000
const BAIMAN_BASE = 4000
const HANEMAN_BASE = 3000

/** 이 손을 친/자·쯔모/론 그대로 두고 기본점만 바꿨을 때 받는 점수. 자리 번호는 계산에 상관없어 고정해 둔다. */
function received(base: number, hand: QuizHand): number {
  const paid = payments({
    base,
    isDealer: hand.isDealer,
    isTsumo: hand.isTsumo,
    winner: 0,
    dealer: hand.isDealer ? 0 : 1,
    discarder: hand.isTsumo ? null : 2,
    honba: 0,
    liable: null,
  })
  return paid[0]
}

interface Candidate {
  distance: number
  value: number
}

/** 판·부 칸에서 이웃한 단계일수록 먼저 나온다. 같은 거리면 정답과 점수가 가까운 쪽 — 그래야 「그럴듯한」 오답이 된다. */
function gridCandidates(hand: QuizHand, answer: number): Candidate[] {
  const fuIndex = Math.max(0, FU_STEPS.indexOf(hand.fu))
  const candidates: Candidate[] = []
  for (let han = MIN_HAN; han <= Math.max(MAX_HAN, hand.han); han += 1) {
    FU_STEPS.forEach((fu, index) => {
      const distance = Math.abs(han - hand.han) + Math.abs(index - fuIndex)
      candidates.push({ distance, value: received(basePoints(han, fu, hand.rules).base, hand) })
    })
  }
  return candidates.sort(
    (a, b) => a.distance - b.distance || Math.abs(a.value - answer) - Math.abs(b.value - answer) || a.value - b.value,
  )
}

/** 역만 손은 판·부가 없으니 이웃 한도 단계(겹역만·삼배만·배만·하네만)가 오답이다. */
function yakumanCandidates(hand: QuizHand): Candidate[] {
  const bases = [YAKUMAN_BASE * (hand.yakumanCount + 1), SANBAIMAN_BASE, BAIMAN_BASE, YAKUMAN_BASE * (hand.yakumanCount - 1), HANEMAN_BASE]
  return bases.filter((base) => base > 0).map((base, distance) => ({ distance, value: received(base, hand) }))
}

/** 점수 맞혀 보기 보기 4개. 같은 손이면 늘 같은 보기다(무작위 없음). */
export function buildScoreQuiz(hand: QuizHand): ScoreQuiz {
  const answer = received(hand.base, hand)
  const isYakumanHand = hand.limit === 'yakuman' && hand.han === 0
  const candidates = isYakumanHand ? yakumanCandidates(hand) : gridCandidates(hand, answer)
  const options = new Set<number>([answer])
  for (const candidate of candidates) {
    if (options.size === OPTION_COUNT) break
    options.add(candidate.value)
  }
  if (options.size < OPTION_COUNT) throw new Error('점수 맞혀 보기 보기를 4개 만들지 못했습니다')
  return { answer, options: [...options].sort((a, b) => a - b) }
}

/** 화료 기록 하나의 점수 맞혀 보기. */
export function quizForWin(win: WinRecord, dealer: Seat, rules: RuleSet): ScoreQuiz {
  return buildScoreQuiz({ ...win.score, isDealer: win.seat === dealer, isTsumo: win.from === null, rules })
}
