import type { RoundAction, Seat } from '../engine/game/types'
import type { PlayerView } from '../engine/game/view'
import { createRng, shuffle } from '../engine/tiles/rng'
import type { Tile } from '../engine/tiles/tile'
import { ukeireAfter } from './eval'
import { eagerResponse, menzenResponse, quickResponse } from './humanCalls'
import { slip } from './mistake'
import { decideWithJudgement, STRONG_DEFENSE, type StrongJudgement } from './strong'
import { BAD_WAIT_TILES, hasYakuWithoutRiichi } from './strongest'

/** 울기 좋아함 · 수비형 · 리치 좋아함 · 빠른 화료형. */
export type Personality = 'caller' | 'defender' | 'riichiLover' | 'speedster'

export const PERSONALITIES: readonly Personality[] = ['caller', 'defender', 'riichiLover', 'speedster']

interface Habit {
  judgement: StrongJudgement
  /** 자기 타패 하나를 조금 나쁜 패로 바꿔 버릴 확률. */
  mistakeRate: number
}

/** 텐파이가 아니면 위협하는 상대가 있을 때 바로 접는다. */
const CAUTIOUS = { foldShanten: 1, minPushValue: Number.POSITIVE_INFINITY }
/** 3샹텐 이상일 때만 접고 손 값은 보지 않는다. */
const BOLD = { foldShanten: 3, minPushValue: 0 }

function goodWaitOrNoYaku(view: PlayerView, tile: Tile): boolean {
  return ukeireAfter(view, tile.kind) > BAD_WAIT_TILES || !hasYakuWithoutRiichi(view, tile)
}

// 실수 확률은 「가끔 한 번」으로 느껴질 만큼만 둔다. 한 국에 열 번 남짓 버리니 서너 국에 한 번쯤이다.
const HABITS: Record<Personality, Habit> = {
  caller: {
    judgement: { defense: STRONG_DEFENSE, allowChi: true, riichi: () => true, respond: eagerResponse },
    mistakeRate: 0.03,
  },
  defender: {
    judgement: { defense: CAUTIOUS, allowChi: false, riichi: goodWaitOrNoYaku },
    mistakeRate: 0.02,
  },
  riichiLover: {
    judgement: { defense: BOLD, allowChi: false, riichi: () => true, respond: menzenResponse },
    mistakeRate: 0.03,
  },
  speedster: {
    // 역이 이미 있으면 리치로 손을 묶지 않고 다마로 빨리 화료한다.
    judgement: { defense: STRONG_DEFENSE, allowChi: true, riichi: (view, tile) => !hasYakuWithoutRiichi(view, tile), respond: quickResponse },
    mistakeRate: 0.03,
  },
}

/**
 * 성격이 있는 사람다운 AI(6단계). 강한 AI 의 효율·수비 위에 성격별 습관(울기·접기·리치)을 얹고,
 * 가끔 샹텐은 같은 조금 나쁜 패를 버린다. 실수도 rng(시드 고정)로 정해 같은 대국이면 같게 나온다.
 */
export function decideHuman(view: PlayerView, rng: () => number, personality: Personality): RoundAction {
  const habit = HABITS[personality]
  return slip(view, decideWithJudgement(view, rng, habit.judgement), rng, habit.mistakeRate)
}

/** 네 자리에 서로 다른 성격을 시드로 정한다. 같은 대국(시드)이면 늘 같은 자리에 같은 성격이다. */
export function seatPersonalities(seed: number): Record<Seat, Personality> {
  const [a, b, c, d] = shuffle(PERSONALITIES, createRng(seed))
  if (a === undefined || b === undefined || c === undefined || d === undefined) throw new Error('성격이 넷이 아닙니다')
  return { 0: a, 1: b, 2: c, 3: d }
}
