import { SEATS } from '../../../engine/game/roundSetup'
import type { Seat } from '../../../engine/game/types'
import { ko } from '../../../shared/i18n/ko'
import styles from './Dialog.module.css'

interface DeltaListProps {
  deltas: Record<Seat, number>
  /** 정산을 반영한 국 종료 점수. */
  scores: Record<Seat, number>
}

function signed(delta: number): string {
  return delta > 0 ? `+${delta}` : String(delta)
}

function toneOf(delta: number): string | undefined {
  if (delta > 0) return styles.gain
  return delta < 0 ? styles.loss : undefined
}

export function DeltaList({ deltas, scores }: DeltaListProps) {
  return (
    <section className={styles.section}>
      <h3 className={styles.subheading}>{ko.result.scoreChanges}</h3>
      <dl className={styles.deltas}>
        {SEATS.map((seat) => (
          <div key={seat} className={styles.deltaRow}>
            <dt>{ko.table.seatNames[seat]}</dt>
            <dd className={toneOf(deltas[seat])}>{signed(deltas[seat])}</dd>
            <dd>{scores[seat]}</dd>
          </div>
        ))}
      </dl>
    </section>
  )
}
