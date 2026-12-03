export type ScoredDrill = 'efficiency' | 'scoring' | 'danger'

export interface Tally {
  correct: number
  solved: number
}

export type SessionScore = Record<ScoredDrill, Tally>

export const EMPTY_SCORE: SessionScore = {
  efficiency: { correct: 0, solved: 0 },
  scoring: { correct: 0, solved: 0 },
  danger: { correct: 0, solved: 0 },
}

/** 진행은 저장하지 않는다(계획 A). 화면을 떠나면 처음부터다. */
export function recordAnswer(score: SessionScore, drill: ScoredDrill, correct: boolean): SessionScore {
  const tally = score[drill]
  return { ...score, [drill]: { correct: tally.correct + (correct ? 1 : 0), solved: tally.solved + 1 } }
}
