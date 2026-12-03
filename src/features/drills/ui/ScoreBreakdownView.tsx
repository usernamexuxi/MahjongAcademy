import { ko } from '../../../shared/i18n/ko'
import type { ScoreBreakdown } from '../model/scoreBreakdown'
import styles from './Drills.module.css'
import { Rows } from './parts'

const text = ko.drills.scoring

/** 점수 풀이: 역·도라 → 부 → 판·부 점수 → 지불 몫. */
export function ScoreBreakdownView({ breakdown }: { breakdown: ScoreBreakdown }) {
  return (
    <>
      <h3 className={styles.sectionTitle}>{text.yakuHeading}</h3>
      <Rows rows={breakdown.rows} />
      <h3 className={styles.sectionTitle}>{text.fuHeading}</h3>
      {breakdown.fu === null ? (
        <p className={styles.note}>{text.fuSkipped}</p>
      ) : (
        <Rows rows={[...breakdown.fu.items, { key: 'total', label: ko.result.fuTotal, value: breakdown.fu.total }]} />
      )}
      <h3 className={styles.sectionTitle}>{text.pointsHeading}</h3>
      <p>{breakdown.pointsLine}</p>
      <h3 className={styles.sectionTitle}>{text.payHeading}</h3>
      <p>{breakdown.payLine}</p>
    </>
  )
}
