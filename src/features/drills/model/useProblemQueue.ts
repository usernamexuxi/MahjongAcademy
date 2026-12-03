import { useState } from 'react'

export interface ProblemQueue<P> {
  problem: P
  /** 고정 문제면 몇 번째인지(1부터), 새로 만든 문제면 null. */
  position: { index: number; total: number } | null
  next(seed: number): void
  fresh(seed: number): void
}

/**
 * 고정 문제를 차례로 내고, 다 풀면 새로 만든 문제를 낸다. 「새 문제」는 언제든 새로 만든 문제로 건너뛴다.
 * 시드는 부르는 쪽(화면)이 정한다 — 모델은 Math.random 을 쓰지 않는다.
 */
export function useProblemQueue<P>(fixed: readonly P[], generate: (seed: number) => P): ProblemQueue<P> {
  const [index, setIndex] = useState(0)
  const [generated, setGenerated] = useState<P | null>(null)
  const fixedProblem = fixed[index]
  const problem = generated ?? fixedProblem
  if (problem === undefined) throw new Error('낼 문제가 없습니다')
  const fresh = (seed: number) => setGenerated(generate(seed))
  return {
    problem,
    position: generated === null ? { index: index + 1, total: fixed.length } : null,
    next: (seed) => {
      if (generated === null && index + 1 < fixed.length) setIndex(index + 1)
      else fresh(seed)
    },
    fresh,
  }
}
