import { ko } from '../../../shared/i18n/ko'
import type { ExplanationRow } from '../model/winExplanation'
import styles from './Dialog.module.css'

/** 역·부 내역 표. total 이 있으면 마지막에 합계 줄을 굵게 붙인다. */
export function Rows({ rows, total }: { rows: readonly ExplanationRow[]; total?: string }) {
  return (
    <dl className={styles.rows}>
      {rows.map((row) => (
        <div key={row.key} className={styles.row}>
          <dt>{row.label}</dt>
          <dd>{row.value}</dd>
        </div>
      ))}
      {total !== undefined && (
        <div className={`${styles.row} ${styles.total}`}>
          <dt>{ko.result.fuTotal}</dt>
          <dd>{total}</dd>
        </div>
      )}
    </dl>
  )
}
