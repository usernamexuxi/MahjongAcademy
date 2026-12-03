import { useState } from 'react'
import { ko } from '../../../shared/i18n/ko'
import buttons from '../../../shared/ui/buttons.module.css'
import { verdictOf } from '../model/reviewLines'
import type { TurnReview } from '../model/reviewTypes'
import styles from './Review.module.css'
import { TurnDetail } from './TurnDetail'

const JUMP_CLASS = { same: styles.jumpSame, different: styles.jumpDifferent, unjudged: styles.jumpUnjudged, timedOut: styles.jumpUnjudged }

/** 내 차례를 한 칸씩(이전·다음) 또는 번호로 바로 오간다. */
export function TurnStepper({ turns }: { turns: readonly TurnReview[] }) {
  const [index, setIndex] = useState(0)
  const turn = turns[index]
  if (turn === undefined) return <p className={styles.note}>{ko.review.noTurns}</p>
  const last = turns.length - 1
  return (
    <div className={styles.stepper}>
      <div className={styles.stepControls}>
        <button type="button" className={buttons.button} disabled={index === 0} onClick={() => setIndex(index - 1)}>
          {ko.review.prev}
        </button>
        <span className={styles.turnTitle} aria-live="polite">
          {ko.review.turnTitle(index + 1, turns.length)}
        </span>
        <button type="button" className={buttons.button} disabled={index === last} onClick={() => setIndex(index + 1)}>
          {ko.review.next}
        </button>
      </div>
      <ol className={styles.jumps} aria-label={ko.review.jumpLabel}>
        {turns.map((item, position) => {
          const verdict = verdictOf(item)
          return (
            <li key={item.number}>
              <button
                type="button"
                className={`${styles.jump} ${JUMP_CLASS[verdict]}`}
                aria-current={position === index ? 'step' : undefined}
                aria-label={`${ko.review.turnButton(position + 1)} ${ko.review.verdict[verdict]}`}
                onClick={() => setIndex(position)}
              >
                {ko.review.turnButton(position + 1)}
              </button>
            </li>
          )
        })}
      </ol>
      <TurnDetail turn={turn} />
    </div>
  )
}
