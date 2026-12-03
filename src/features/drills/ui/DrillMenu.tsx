import { ko } from '../../../shared/i18n/ko'
import buttons from '../../../shared/ui/buttons.module.css'
import type { SessionScore } from '../model/sessionScore'
import styles from './Drills.module.css'

export type DrillKind = keyof typeof ko.drills.menu

interface DrillMenuProps {
  /** 이 단계에서 보여 줄 문제집. */
  kinds: readonly DrillKind[]
  score: SessionScore
  onOpen(kind: DrillKind): void
}

export function DrillMenu({ kinds, score, onOpen }: DrillMenuProps) {
  return (
    <ul className={styles.menu}>
      {kinds.map((kind) => {
        const item = ko.drills.menu[kind]
        const tally = kind === 'yaku' ? null : score[kind]
        return (
          <li key={kind} className={styles.menuItem}>
            <span className={styles.menuText}>
              <strong>{item.name}</strong>
              <span>{item.text}</span>
              {tally !== null && tally.solved > 0 && <span className={styles.score}>{ko.drills.score(tally.correct, tally.solved)}</span>}
            </span>
            <button type="button" className={`${buttons.button} ${buttons.primary}`} onClick={() => onOpen(kind)}>
              {kind === 'yaku' ? ko.drills.browse : ko.drills.open}
            </button>
          </li>
        )
      })}
    </ul>
  )
}
