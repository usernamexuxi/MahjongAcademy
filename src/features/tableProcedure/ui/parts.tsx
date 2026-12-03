import { useState, type ReactNode } from 'react'
import { ko } from '../../../shared/i18n/ko'
import buttons from '../../../shared/ui/buttons.module.css'
import type { Dice } from '../model/dice'
import styles from './TableProcedure.module.css'

export function Verdict({ correct, children }: { correct: boolean; children: ReactNode }) {
  return (
    <div role="status" className={`${styles.feedback} ${correct ? styles.correct : styles.incorrect}`}>
      <p className={styles.verdict}>{correct ? ko.practice.correct : ko.practice.wrong}</p>
      {children}
    </div>
  )
}

export function DiceView({ dice }: { dice: Dice }) {
  return (
    <div className={styles.row}>
      <ul className={styles.dice} aria-label={ko.practice.dice.rolled(dice[0], dice[1])}>
        <li className={styles.die}>{dice[0]}</li>
        <li className={styles.die}>{dice[1]}</li>
      </ul>
      <span>{ko.practice.dice.rolled(dice[0], dice[1])}</span>
    </div>
  )
}

export interface Choice<T> {
  value: T
  label: string
}

interface ChoiceQuestionProps<T> {
  question: string
  choices: readonly Choice<T>[]
  answer: T
  /** 답한 뒤 맞았든 틀렸든 보여 줄 풀이. */
  explain: ReactNode
  onAnswered?(correct: boolean): void
}

/** 보기 중 하나를 고르는 문제. 한 번 고르면 바꿀 수 없고 정답·풀이를 보여 준다. 새 문제는 key 로 새로 만든다. */
export function ChoiceQuestion<T extends string | number>({ question, choices, answer, explain, onAnswered }: ChoiceQuestionProps<T>) {
  const [picked, setPicked] = useState<T | null>(null)
  const choose = (value: T) => {
    setPicked(value)
    onAnswered?.(value === answer)
  }
  return (
    <>
      <p className={styles.prompt}>{question}</p>
      <div className={styles.choices}>
        {choices.map((choice) => (
          <button
            key={choice.value}
            type="button"
            className={`${buttons.button} ${picked === choice.value ? styles.picked : ''}`}
            disabled={picked !== null}
            aria-pressed={picked === choice.value}
            onClick={() => choose(choice.value)}
          >
            {choice.label}
          </button>
        ))}
      </div>
      {picked !== null && <Verdict correct={picked === answer}>{explain}</Verdict>}
    </>
  )
}
