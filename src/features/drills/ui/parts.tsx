import type { ReactNode } from 'react'
import type { TileKind } from '../../../engine/tiles/tile'
import { ko } from '../../../shared/i18n/ko'
import { withOccurrenceKeys } from '../../../shared/lib/occurrenceKeys'
import buttons from '../../../shared/ui/buttons.module.css'
import { TileFace, type TileSize } from '../../../shared/ui/tile/TileFace'
import type { BreakdownRow } from '../model/scoreBreakdown'
import styles from './Drills.module.css'

export function Verdict({ correct, children }: { correct: boolean; children: ReactNode }) {
  return (
    <div role="status" className={`${styles.feedback} ${correct ? styles.correct : styles.incorrect}`}>
      <p className={styles.verdict}>{correct ? ko.drills.correct : ko.drills.incorrect}</p>
      {children}
    </div>
  )
}

/** 엔진이 돌려준 kind 목록(유효패 등)을 그린다. */
export function KindRow({ kinds, size = 'sm' }: { kinds: readonly TileKind[]; size?: TileSize }) {
  return (
    <ul className={styles.tiles}>
      {withOccurrenceKeys(kinds, (kind) => kind).map(({ key, item }) => (
        <li key={key}>
          <TileFace kind={item} size={size} />
        </li>
      ))}
    </ul>
  )
}

export function Rows({ rows }: { rows: readonly BreakdownRow[] }) {
  return (
    <dl className={styles.rows}>
      {rows.map((row) => (
        <div key={row.key} className={styles.rowPair}>
          <dt>{row.label}</dt>
          <dd>{row.value}</dd>
        </div>
      ))}
    </dl>
  )
}

interface ProblemNavProps {
  position: { index: number; total: number } | null
  answered: boolean
  onNext(): void
  onFresh(): void
}

/** 몇 번째 문제인지와 다음·새 문제 버튼. 다음 문제는 답한 뒤에만 나온다. */
export function ProblemNav({ position, answered, onNext, onFresh }: ProblemNavProps) {
  return (
    <div className={styles.navBar}>
      <span className={styles.meta}>
        {position === null ? ko.drills.randomProblem : ko.drills.problemOf(position.index, position.total)}
      </span>
      <div className={styles.nav}>
        <button type="button" className={buttons.button} onClick={onFresh}>
          {ko.drills.newProblem}
        </button>
        {answered && (
          <button type="button" className={`${buttons.button} ${buttons.primary}`} onClick={onNext}>
            {ko.drills.next}
          </button>
        )}
      </div>
    </div>
  )
}
