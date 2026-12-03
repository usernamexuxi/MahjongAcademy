import { ko } from '../../../../shared/i18n/ko'
import buttons from '../../../../shared/ui/buttons.module.css'
import { BUTTON_LABELS } from '../../content/buttonLabels'
import type { CallButton, PriorityQuestion } from '../../content/types'
import { firstCall } from '../../model/priorityJudge'
import { useAnswer } from '../../model/useAnswer'
import { Feedback } from '../parts/Feedback'
import styles from '../Tutorial.module.css'

interface Props {
  question: PriorityQuestion
  onAnswered(): void
}

export function PriorityQuestionView({ question, onAnswered }: Props) {
  const t = ko.tutorial
  const { answer, submit, reset } = useAnswer<CallButton>(onAnswered)
  return (
    <>
      <p className={styles.prompt}>{t.priorityPrompt}</p>
      <div className={styles.choices}>
        {question.choices.map((key) => (
          <button key={key} type="button" className={buttons.button} disabled={answer !== null} onClick={() => submit(key)}>
            {BUTTON_LABELS[key]}
          </button>
        ))}
      </div>
      {answer !== null && (
        <Feedback correct={answer === firstCall(question.choices)} onRetry={reset}>
          <p>{t.priorityWhy(BUTTON_LABELS)}</p>
        </Feedback>
      )}
    </>
  )
}
