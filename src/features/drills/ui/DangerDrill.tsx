import { useState } from 'react'
import { DANGER_PROBLEMS } from '../content/dangerProblems'
import type { DangerProblem } from '../content/types'
import { generateDangerProblem } from '../model/dangerGen'
import { useProblemQueue } from '../model/useProblemQueue'
import { DangerQuestion } from './DangerQuestion'
import { ProblemNav } from './parts'
import { newSeed } from './seed'

export function DangerDrill({ onAnswered }: { onAnswered(correct: boolean): void }) {
  const queue = useProblemQueue<DangerProblem>(DANGER_PROBLEMS, generateDangerProblem)
  const [answeredId, setAnsweredId] = useState<string | null>(null)
  const answered = answeredId === queue.problem.id
  return (
    <>
      <DangerQuestion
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
