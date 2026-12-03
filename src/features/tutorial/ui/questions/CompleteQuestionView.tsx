import { ko } from '../../../../shared/i18n/ko'
import buttons from '../../../../shared/ui/buttons.module.css'
import type { CompleteQuestion } from '../../content/types'
import { completeDecomposition } from '../../model/judge'
import { useAnswer } from '../../model/useAnswer'
import { Feedback } from '../parts/Feedback'
import { TileRow } from '../parts/TileRow'
import styles from '../Tutorial.module.css'
import { CompleteResult } from './results'

interface Props {
  question: CompleteQuestion
  onAnswered(): void
}

export function CompleteQuestionView({ question, onAnswered }: Props) {
  const { answer, submit, reset } = useAnswer<boolean>(onAnswered)
  const isComplete = completeDecomposition(question.hand) !== null
  return (
    <>
      <p className={styles.prompt}>{ko.tutorial.prompts.complete}</p>
      <TileRow notation={question.hand} label={ko.tutorial.hand} />
      <div className={styles.choices}>
        <button type="button" className={buttons.button} disabled={answer !== null} onClick={() => submit(true)}>
          {ko.tutorial.yes}
        </button>
        <button type="button" className={buttons.button} disabled={answer !== null} onClick={() => submit(false)}>
          {ko.tutorial.no}
        </button>
      </div>
      {answer !== null && (
        <Feedback correct={answer === isComplete} onRetry={reset}>
          <CompleteResult question={question} />
        </Feedback>
      )}
    </>
  )
}
