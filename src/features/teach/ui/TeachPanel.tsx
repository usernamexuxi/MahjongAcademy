import { useState } from 'react'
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

/** 폰 가로처럼 낮은 화면. 대국 화면이 크기를 줄이는 기준(TableScreen.module.css)과 같다. */
const SHORT_SCREEN = '(max-height: 520px)'

/** 낮은 화면에서는 설명 칸이 판을 많이 가려 처음엔 접어 둔다. 서버 렌더·matchMedia 가 없는 곳은 펼친다. */
function startsFolded(): boolean {
  return typeof window !== 'undefined' && typeof window.matchMedia === 'function' && window.matchMedia(SHORT_SCREEN).matches
}

/** 판을 가리지 않는 설명 칸. 설명마다 첫 줄을 굵게, 이유는 그 아래 작은 글씨로 둔다. 접고 펼 수 있다. */
export function TeachPanel({ notes, heading = ko.teach.heading }: TeachPanelProps) {
  const [folded, setFolded] = useState(startsFolded)
  if (notes.length === 0) return null
  const items = withOccurrenceKeys(notes, (note) => JSON.stringify(note))
  return (
    <aside className={styles.panel} aria-label={heading} aria-live="polite" data-testid="teach-panel" data-folded={folded}>
      <div className={styles.header}>
        <h2 className={styles.heading}>{heading}</h2>
        <button type="button" className={styles.fold} aria-expanded={!folded} onClick={() => setFolded(!folded)}>
          {folded ? ko.teach.unfold(notes.length) : ko.teach.fold}
        </button>
      </div>
      <ul className={styles.notes} hidden={folded}>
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
