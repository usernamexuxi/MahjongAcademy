import type { MatchOptions } from '../../home'
import { ko } from '../../../shared/i18n/ko'
import buttons from '../../../shared/ui/buttons.module.css'
import { LEVELS, levelMatchOptions, type Level } from '../model/levels'
import { LevelCard } from './LevelCard'
import styles from './LevelSelectScreen.module.css'

interface LevelSelectScreenProps {
  onTutorial(): void
  onMatch(options: MatchOptions): void
  onFreeMatch(): void
}

export function LevelSelectScreen({ onTutorial, onMatch, onFreeMatch }: LevelSelectScreenProps) {
  const enter = (level: Level) => {
    if (level.play.kind === 'tutorial') onTutorial()
    else onMatch(levelMatchOptions(level.play.choice))
  }
  return (
    <main className={styles.screen}>
      <h1 className={styles.title}>{ko.app.title}</h1>
      <p className={styles.intro}>{ko.levels.intro}</p>
      <ol className={styles.cards} aria-label={ko.levels.heading}>
        {LEVELS.map((level) => (
          <LevelCard key={level.id} level={level} onEnter={enter} />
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
