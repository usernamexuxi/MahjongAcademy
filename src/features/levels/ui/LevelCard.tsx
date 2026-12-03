import { ko } from '../../../shared/i18n/ko'
import buttons from '../../../shared/ui/buttons.module.css'
import type { Level } from '../model/levels'
import styles from './LevelSelectScreen.module.css'

interface LevelCardProps {
  level: Level
  onEnter(level: Level): void
}

export function LevelCard({ level, onEnter }: LevelCardProps) {
  const text = ko.levels.items[level.id]
  const buttonLabel = level.play.kind === 'tutorial' ? ko.levels.startTutorial : ko.levels.startMatch
  return (
    <li className={styles.card}>
      <h2 className={styles.cardTitle}>
        <span className={styles.levelLabel}>{ko.levels.levelLabel(level.id)}</span> {text.name}
      </h2>
      <dl className={styles.facts}>
        <dt>{ko.levels.learn}</dt>
        <dd>{text.learn}</dd>
        <dt>{ko.levels.practice}</dt>
        <dd>{text.practice}</dd>
      </dl>
      <button
        type="button"
        className={[buttons.button, level.play.kind === 'tutorial' && buttons.primary, styles.enter].filter(Boolean).join(' ')}
        onClick={() => onEnter(level)}
      >
        {buttonLabel}
      </button>
    </li>
  )
}
