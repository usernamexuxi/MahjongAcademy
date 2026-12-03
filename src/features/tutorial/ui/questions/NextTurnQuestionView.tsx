import { ko } from '../../../../shared/i18n/ko'
import buttons from '../../../../shared/ui/buttons.module.css'
import type { NextTurnQuestion, SeatDirection } from '../../content/types'
import { nextTurnDirection } from '../../model/flowJudge'
import { useAnswer } from '../../model/useAnswer'
import { Feedback } from '../parts/Feedback'
import styles from '../Tutorial.module.css'
import { NextTurnResult } from './flowResults'

interface Props {
  question: NextTurnQuestion
  onAnswered(): void
}

const DIRECTIONS: readonly SeatDirection[] = ['left', 'across', 'right']

export function NextTurnQuestionView({ onAnswered }: Props) {
  const t = ko.tutorial
  const { answer, submit, reset } = useAnswer<SeatDirection>(onAnswered)
  return (
    <>
      <p className={styles.prompt}>{t.prompts.nextTurn}</p>
      <div className={styles.choices}>
        {DIRECTIONS.map((direction) => (
          <button key={direction} type="button" className={buttons.button} disabled={answer !== null} onClick={() => submit(direction)}>
            {t.direction[direction]}
          </button>
        ))}
      </div>
      {answer !== null && (
        <Feedback correct={answer === nextTurnDirection()} onRetry={reset}>
          <NextTurnResult />
        </Feedback>
      )}
    </>
  )
}
