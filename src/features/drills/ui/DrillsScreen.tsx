import { useState } from 'react'
import { ko } from '../../../shared/i18n/ko'
import buttons from '../../../shared/ui/buttons.module.css'
import { EMPTY_SCORE, recordAnswer, type ScoredDrill, type SessionScore } from '../model/sessionScore'
import { DrillMenu, type DrillKind } from './DrillMenu'
import styles from './Drills.module.css'
import { EfficiencyDrill } from './EfficiencyDrill'
import { ScoringDrill } from './ScoringDrill'
import { YakuDictionary } from './YakuDictionary'

interface DrillsScreenProps {
  onBack(): void
}

export function DrillBody({ kind, onAnswered }: { kind: DrillKind; onAnswered(drill: ScoredDrill, correct: boolean): void }) {
  if (kind === 'yaku') return <YakuDictionary />
  return (
    <div className={styles.panel}>
      {kind === 'efficiency' ? (
        <EfficiencyDrill onAnswered={(correct) => onAnswered('efficiency', correct)} />
      ) : (
        <ScoringDrill onAnswered={(correct) => onAnswered('scoring', correct)} />
      )}
    </div>
  )
}

/** 문제집 목록과 각 문제집. 맞힌 수는 이 화면 안에서만 센다(저장하지 않는다). */
export function DrillsScreen({ onBack }: DrillsScreenProps) {
  const [open, setOpen] = useState<DrillKind | null>(null)
  const [score, setScore] = useState<SessionScore>(EMPTY_SCORE)
  const record = (drill: ScoredDrill, correct: boolean) => setScore((current) => recordAnswer(current, drill, correct))
  const tally = open === null || open === 'yaku' ? null : score[open]
  return (
    <main className={styles.screen}>
      <header className={styles.header}>
        <h1 className={styles.headerTitle}>{open === null ? ko.drills.heading : ko.drills.menu[open].name}</h1>
        {tally !== null && <span className={styles.score}>{ko.drills.score(tally.correct, tally.solved)}</span>}
        <button type="button" className={buttons.button} onClick={open === null ? onBack : () => setOpen(null)}>
          {open === null ? ko.drills.backToLevels : ko.drills.backToMenu}
        </button>
      </header>
      {open === null ? (
        <>
          <p className={styles.intro}>{ko.drills.intro}</p>
          <DrillMenu score={score} onOpen={setOpen} />
        </>
      ) : (
        <DrillBody kind={open} onAnswered={record} />
      )}
    </main>
  )
}
