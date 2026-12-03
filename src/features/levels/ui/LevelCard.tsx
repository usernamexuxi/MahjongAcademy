import type { MatchChoice } from '../../home'
import type { TutorialLevel } from '../../tutorial'
import { ko } from '../../../shared/i18n/ko'
import buttons from '../../../shared/ui/buttons.module.css'
import type { Level } from '../model/levels'
import styles from './LevelSelectScreen.module.css'

/** 1단계 대국은 튜토리얼 다음에 맛보는 연습이라 버튼 이름을 달리한다. */
const PRACTICE_LEVEL = 1

function drillsButtonLabel(kinds: Level['drills']): string {
  const [only, ...rest] = kinds
  return only !== undefined && rest.length === 0 ? ko.drills.singleLevelButton[only] : ko.drills.levelButton
}

interface LevelCardProps {
  level: Level
  onTutorial(level: TutorialLevel): void
  onDrills(kinds: Level['drills']): void
  onProcedure(): void
  onMatch(choice: MatchChoice): void
}

export function LevelCard({ level, onTutorial, onDrills, onProcedure, onMatch }: LevelCardProps) {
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
        {level.drills.length > 0 && (
          <button type="button" className={`${buttons.button} ${buttons.primary}`} onClick={() => onDrills(level.drills)}>
            {drillsButtonLabel(level.drills)}
          </button>
        )}
        {level.procedure && (
          <button type="button" className={`${buttons.button} ${buttons.primary}`} onClick={onProcedure}>
            {ko.practice.open}
          </button>
        )}
        {match !== null && (
          <button type="button" className={buttons.button} onClick={() => onMatch(match)}>
            {level.id === PRACTICE_LEVEL ? ko.levels.practiceMatch : ko.levels.startMatch}
          </button>
        )}
      </div>
    </li>
  )
}
