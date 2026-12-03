import type { MatchState } from '../../../engine/game/match'
import { ko } from '../../../shared/i18n/ko'
import { withOccurrenceKeys } from '../../../shared/lib/occurrenceKeys'
import { drawTitle, WinDetail } from '../../result'
import { mistakeLine } from '../model/reviewLines'
import type { RoundReview } from '../model/reviewTypes'
import styles from './Review.module.css'
import { TurnStepper } from './TurnStepper'

/** 국이 끝나 모든 패가 공개된 뒤의 풀이라 결과 창과 같은 화료 풀이를 그대로 쓴다. */
function RoundOutcome({ end }: { end: MatchState }) {
  const result = end.round.result
  if (result === null) return null
  return (
    <section className={styles.section}>
      <h3 className={styles.heading}>{ko.review.outcomeHeading}</h3>
      {result.type === 'win' ? (
        result.wins.map((win) => <WinDetail key={win.seat} match={end} win={win} />)
      ) : (
        <p className={styles.note}>{drawTitle(result)}</p>
      )}
    </section>
  )
}

function Summary({ review }: { review: RoundReview }) {
  const lines = review.mistakes.map(mistakeLine)
  return (
    <section className={styles.section}>
      <h3 className={styles.heading}>{ko.review.summaryHeading}</h3>
      <p className={styles.note}>{ko.review.agreement(review.agreed, review.judged)}</p>
      <h4 className={styles.minorHeading}>{ko.review.mistakesHeading}</h4>
      {lines.length === 0 ? (
        <p className={styles.note}>{ko.review.noMistakes}</p>
      ) : (
        <ul className={styles.mistakes}>
          {withOccurrenceKeys(lines, (line) => line).map(({ key, item }) => (
            <li key={key}>{item}</li>
          ))}
        </ul>
      )}
    </section>
  )
}

export function RoundReviewView({ review }: { review: RoundReview }) {
  return (
    <div className={styles.round}>
      <Summary review={review} />
      <section className={styles.section}>
        <h3 className={styles.heading}>{ko.review.turnsHeading}</h3>
        <TurnStepper turns={review.turns} />
      </section>
      <RoundOutcome end={review.end} />
    </div>
  )
}
