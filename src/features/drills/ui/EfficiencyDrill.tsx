import { useState } from 'react'
import { EFFICIENCY_PROBLEMS } from '../content/efficiencyProblems'
import type { EfficiencyProblem } from '../content/types'
import { generateEfficiencyProblem } from '../model/efficiencyGen'
import { useProblemQueue } from '../model/useProblemQueue'
import { EfficiencyQuestion } from './EfficiencyQuestion'
import { ProblemNav } from './parts'
import { newSeed } from './seed'

export function EfficiencyDrill({ onAnswered }: { onAnswered(correct: boolean): void }) {
  const queue = useProblemQueue<EfficiencyProblem>(EFFICIENCY_PROBLEMS, generateEfficiencyProblem)
  const [answeredId, setAnsweredId] = useState<string | null>(null)
  const answered = answeredId === queue.problem.id
  return (
    <>
      <EfficiencyQuestion
        key={queue.problem.id}
        problem={queue.problem}
        onAnswered={(correct) => {
          setAnsweredId(queue.problem.id)
          onAnswered(correct)
        }}
      />
      <ProblemNav
        position={queue.position}
        answered={answered}
        onNext={() => queue.next(newSeed())}
        onFresh={() => queue.fresh(newSeed())}
      />
    </>
  )
}
