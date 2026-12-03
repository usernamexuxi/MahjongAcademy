import type { MatchChoice } from '../../home'
import type { TutorialLevel } from '../../tutorial'
import { ko } from '../../../shared/i18n/ko'
import buttons from '../../../shared/ui/buttons.module.css'
import type { Level } from '../model/levels'
import styles from './LevelSelectScreen.module.css'

interface LevelCardProps {
  level: Level
  onTutorial(level: TutorialLevel): void
  onMatch(choice: MatchChoice): void
}

export function LevelCard({ level, onTutorial, onMatch }: LevelCardProps) {
  const text = ko.levels.items[level.id]
  const { tutorial, match } = level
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
      <div className={styles.enter}>
        {tutorial !== null && (
          <button type="button" className={`${buttons.button} ${buttons.primary}`} onClick={() => onTutorial(tutorial)}>
            {ko.levels.startTutorial}
          </button>
        )}
        {match !== null && (
          <button type="button" className={buttons.button} onClick={() => onMatch(match)}>
            {ko.levels.startMatch}
          </button>
        )}
      </div>
    </li>
  )
}
