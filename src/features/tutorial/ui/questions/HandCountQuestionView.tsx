import { ko } from '../../../../shared/i18n/ko'
import buttons from '../../../../shared/ui/buttons.module.css'
import type { HandCountQuestion } from '../../content/types'
import { handCountAt } from '../../model/flowJudge'
import { useAnswer } from '../../model/useAnswer'
import { Feedback } from '../parts/Feedback'
import styles from '../Tutorial.module.css'
import { HandCountResult } from './flowResults'

interface Props {
  question: HandCountQuestion
  onAnswered(): void
}

export function HandCountQuestionView({ question, onAnswered }: Props) {
  const t = ko.tutorial
  const { answer, submit, reset } = useAnswer<number>(onAnswered)
  return (
    <>
      <p className={styles.prompt}>{t.prompts.handCount[question.moment]}</p>
      <div className={styles.choices}>
        {question.choices.map((count) => (
          <button key={count} type="button" className={buttons.button} disabled={answer !== null} onClick={() => submit(count)}>
            {t.tileCount(count)}
          </button>
        ))}
      </div>
      {answer !== null && (
        <Feedback correct={answer === handCountAt(question.moment)} onRetry={reset}>
          <HandCountResult />
        </Feedback>
      )}
    </>
  )
}
