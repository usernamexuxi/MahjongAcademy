import { ko } from '../../../../shared/i18n/ko'
import buttons from '../../../../shared/ui/buttons.module.css'
import { BUTTON_LABELS } from '../../content/buttonLabels'
import type { ButtonKey, ButtonQuestion } from '../../content/types'
import { buttonFor } from '../../model/buttonJudge'
import { useAnswer } from '../../model/useAnswer'
import { Feedback } from '../parts/Feedback'
import styles from '../Tutorial.module.css'

interface Props {
  question: ButtonQuestion
  onAnswered(): void
}

export function ButtonQuestionView({ question, onAnswered }: Props) {
  const text = ko.tutorial.lessons.screen
  const { answer, submit, reset } = useAnswer<ButtonKey>(onAnswered)
  return (
    <>
      <p className={styles.prompt}>{text.prompts[question.scene]}</p>
      <div className={styles.choices}>
        {question.choices.map((key) => (
          <button key={key} type="button" className={buttons.button} disabled={answer !== null} onClick={() => submit(key)}>
            {BUTTON_LABELS[key]}
          </button>
        ))}
      </div>
      {answer !== null && (
        <Feedback correct={answer === buttonFor(question.scene)} onRetry={reset}>
          <p>{text.why[question.scene](BUTTON_LABELS)}</p>
        </Feedback>
      )}
    </>
  )
}
