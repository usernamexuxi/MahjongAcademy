import type { Seat } from '../../../engine/game/types'
import type { CallBubble } from '../model/callBubbles'
import styles from './CallBubbles.module.css'

const SEAT_CLASS: Record<Seat, string | undefined> = {
  0: styles.me,
  1: styles.right,
  2: styles.top,
  3: styles.left,
}

/** 선언한 자리 쪽 판 가장자리에 크게 띄운다. 화면 낭독기도 바로 읽도록 알림 영역으로 둔다. */
export function CallBubbles({ bubbles }: { bubbles: readonly CallBubble[] }) {
  return (
    <div className={styles.layer} aria-live="assertive">
      {bubbles.map((bubble) => (
        <p key={bubble.seat} className={`${styles.bubble} ${SEAT_CLASS[bubble.seat]}`} data-testid="call-bubble">
          {bubble.label}
        </p>
      ))}
    </div>
  )
}
