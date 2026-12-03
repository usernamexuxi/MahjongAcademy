import { useState } from 'react'

export interface AnswerControls<A> {
  answer: A | null
  submit(answer: A): void
  reset(): void
}

/** 문제 하나의 제출 상태. 제출하면 레슨 진행에도 알린다(틀려도 풀이를 봤으면 다음 장으로 갈 수 있다). */
export function useAnswer<A>(onAnswered: () => void): AnswerControls<A> {
  const [answer, setAnswer] = useState<A | null>(null)
  return {
    answer,
    submit: (value) => {
      setAnswer(value)
      onAnswered()
    },
    reset: () => setAnswer(null),
  }
}
