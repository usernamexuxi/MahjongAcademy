import { ko } from '../../../shared/i18n/ko'
import { withOccurrenceKeys } from '../../../shared/lib/occurrenceKeys'
import { teachLines } from '../model/teachLines'
import type { TeachNote } from '../model/types'
import styles from './TeachPanel.module.css'

interface TeachPanelProps {
  notes: readonly TeachNote[]
  /** 같은 칸을 3단계 힌트에도 쓴다. 기본은 「설명」. */
  heading?: string
}

/** 판을 가리지 않는 설명 칸. 설명마다 첫 줄을 굵게, 이유는 그 아래 작은 글씨로 둔다. */
export function TeachPanel({ notes, heading = ko.teach.heading }: TeachPanelProps) {
  if (notes.length === 0) return null
  const items = withOccurrenceKeys(notes, (note) => JSON.stringify(note))
  return (
    <aside className={styles.panel} aria-label={heading} aria-live="polite" data-testid="teach-panel">
      <h2 className={styles.heading}>{heading}</h2>
      <ul className={styles.notes}>
        {items.map(({ key, item }) => {
          const [head, ...rest] = teachLines(item)
          return (
            <li key={key} className={item.type === 'callLosesYaku' ? styles.warning : styles.note}>
              <p className={styles.head}>{head}</p>
              {rest.length > 0 && (
                <ul className={styles.reasons}>
                  {withOccurrenceKeys(rest, (line) => line).map((line) => (
                    <li key={line.key}>{line.item}</li>
                  ))}
                </ul>
              )}
            </li>
          )
        })}
      </ul>
    </aside>
  )
}
