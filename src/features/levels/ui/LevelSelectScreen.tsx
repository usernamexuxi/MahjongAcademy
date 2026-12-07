import type { MatchOptions } from '../../home'
import type { TutorialLevel } from '../../tutorial'
import { SoundToggle, useSoundSetting } from '../../sound'
import { ko } from '../../../shared/i18n/ko'
import buttons from '../../../shared/ui/buttons.module.css'
import { LEVELS, levelMatchOptions, type Level, type LevelId } from '../model/levels'
import { LevelCard } from './LevelCard'
import styles from './LevelSelectScreen.module.css'

interface LevelSelectScreenProps {
  onTutorial(level: TutorialLevel): void
  onDrills(kinds: Level['drills']): void
  onProcedure(): void
  onMatch(options: MatchOptions, level: LevelId): void
  onFreeMatch(): void
  onStats(): void
}

export function LevelSelectScreen({ onTutorial, onDrills, onProcedure, onMatch, onFreeMatch, onStats }: LevelSelectScreenProps) {
  const sound = useSoundSetting()
  return (
    <main className={styles.screen}>
      <h1 className={styles.title}>{ko.app.title}</h1>
      <p className={styles.intro}>{ko.levels.intro}</p>
      <ol className={styles.cards} aria-label={ko.levels.heading}>
        {LEVELS.map((level) => (
          <LevelCard key={level.id} level={level} onTutorial={onTutorial} onDrills={onDrills} onProcedure={onProcedure} onMatch={(choice) => onMatch(levelMatchOptions(choice), level.id)} />
        ))}
      </ol>
      <div className={styles.free}>
        <span>{ko.levels.freeMatchHint}</span>
        <button type="button" className={buttons.button} onClick={onFreeMatch}>
          {ko.levels.freeMatch}
        </button>
        <button type="button" className={buttons.button} onClick={onStats}>
          {ko.stats.open}
        </button>
        <SoundToggle sound={sound} variant="label" />
      </div>
    </main>
  )
}
