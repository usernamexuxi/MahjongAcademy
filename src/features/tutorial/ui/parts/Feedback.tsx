import type { ReactNode } from 'react'
import { ko } from '../../../../shared/i18n/ko'
import buttons from '../../../../shared/ui/buttons.module.css'
import styles from '../Tutorial.module.css'

interface FeedbackProps {
  correct: boolean
  onRetry(): void
  children: ReactNode
}

export function Feedback({ correct, onRetry, children }: FeedbackProps) {
  return (
    <div role="status" className={`${styles.feedback} ${correct ? styles.correct : styles.incorrect}`}>
      <p className={styles.verdict}>{correct ? ko.tutorial.correct : ko.tutorial.incorrect}</p>
      {children}
      {!correct && (
        <button type="button" className={buttons.button} onClick={onRetry}>
          {ko.tutorial.retry}
        </button>
      )}
    </div>
  )
}
