import type { MatchOptions } from '../../home'
import type { TutorialLevel } from '../../tutorial'
import { ko } from '../../../shared/i18n/ko'
import buttons from '../../../shared/ui/buttons.module.css'
import { LEVELS, levelMatchOptions } from '../model/levels'
import { LevelCard } from './LevelCard'
import styles from './LevelSelectScreen.module.css'

interface LevelSelectScreenProps {
  onTutorial(level: TutorialLevel): void
  onDrills(): void
  onMatch(options: MatchOptions): void
  onFreeMatch(): void
}

export function LevelSelectScreen({ onTutorial, onDrills, onMatch, onFreeMatch }: LevelSelectScreenProps) {
  return (
    <main className={styles.screen}>
      <h1 className={styles.title}>{ko.app.title}</h1>
      <p className={styles.intro}>{ko.levels.intro}</p>
      <ol className={styles.cards} aria-label={ko.levels.heading}>
        {LEVELS.map((level) => (
          <LevelCard key={level.id} level={level} onTutorial={onTutorial} onDrills={onDrills} onMatch={(choice) => onMatch(levelMatchOptions(choice))} />
        ))}
      </ol>
      <div className={styles.free}>
        <span>{ko.levels.freeMatchHint}</span>
        <button type="button" className={buttons.button} onClick={onFreeMatch}>
          {ko.levels.freeMatch}
        </button>
      </div>
    </main>
  )
}
