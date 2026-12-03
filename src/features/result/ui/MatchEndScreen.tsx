import { useId } from 'react'
import type { Standing } from '../../../engine/game/match'
import { ko } from '../../../shared/i18n/ko'
import buttons from '../../../shared/ui/buttons.module.css'
import styles from './MatchEndScreen.module.css'

interface MatchEndScreenProps {
  standings: readonly Standing[]
  onHome(): void
  /** 방금 끝난 대국을 복기한다. */
  onReview(): void
}

/** 최종 순위. 결과는 우마·오카(1위)까지 더한 값이라 점수 순서와 결과 부호가 다를 수 있다. */
export function MatchEndScreen({ standings, onHome, onReview }: MatchEndScreenProps) {
  const titleId = useId()
  return (
    <main className={styles.screen} aria-labelledby={titleId}>
      <h1 id={titleId} className={styles.title}>
        {ko.matchEnd.title}
      </h1>
      <table className={styles.standings}>
        <thead>
          <tr>
            <th scope="col">{ko.matchEnd.rank}</th>
            <th scope="col">{ko.matchEnd.seat}</th>
            <th scope="col">{ko.matchEnd.points}</th>
            <th scope="col">{ko.matchEnd.result}</th>
          </tr>
        </thead>
        <tbody>
          {standings.map((standing) => (
            <tr key={standing.seat} className={standing.rank === 1 ? styles.first : undefined}>
              <td>{ko.matchEnd.rankLabel(standing.rank)}</td>
              <th scope="row">{ko.table.seatNames[standing.seat]}</th>
              <td>{standing.points}</td>
              <td>{ko.matchEnd.signedResult(standing.result)}</td>
            </tr>
          ))}
        </tbody>
      </table>
      <div className={styles.actions}>
        <button type="button" className={buttons.button} onClick={onReview}>
          {ko.review.open}
        </button>
        <button type="button" className={`${buttons.button} ${buttons.primary}`} onClick={onHome}>
          {ko.matchEnd.home}
        </button>
      </div>
    </main>
  )
}
