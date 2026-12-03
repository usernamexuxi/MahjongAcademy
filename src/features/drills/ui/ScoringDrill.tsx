import { useState } from 'react'
import { SCORING_PROBLEMS } from '../content/scoringProblems'
import type { ScoringProblem } from '../content/types'
import { generateScoringProblem } from '../model/scoringGen'
import { useProblemQueue } from '../model/useProblemQueue'
import { ProblemNav } from './parts'
import { ScoringQuestion } from './ScoringQuestion'
import { newSeed } from './seed'

export function ScoringDrill({ onAnswered }: { onAnswered(correct: boolean): void }) {
  const queue = useProblemQueue<ScoringProblem>(SCORING_PROBLEMS, generateScoringProblem)
  const [answeredId, setAnsweredId] = useState<string | null>(null)
  return (
    <>
      <ScoringQuestion
        key={queue.problem.id}
        problem={queue.problem}
        onAnswered={(correct) => {
          setAnsweredId(queue.problem.id)
          onAnswered(correct)
        }}
      />
      <ProblemNav
        position={queue.position}
        answered={answeredId === queue.problem.id}
        onNext={() => queue.next(newSeed())}
        onFresh={() => queue.fresh(newSeed())}
      />
    </>
  )
}
