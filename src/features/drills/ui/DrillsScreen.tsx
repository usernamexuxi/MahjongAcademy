import { useState, type ReactNode } from 'react'
import { ko } from '../../../shared/i18n/ko'
import buttons from '../../../shared/ui/buttons.module.css'
import { EMPTY_SCORE, recordAnswer, type ScoredDrill, type SessionScore } from '../model/sessionScore'
import { DangerDrill } from './DangerDrill'
import { DrillMenu, type DrillKind } from './DrillMenu'
import styles from './Drills.module.css'
import { EfficiencyDrill } from './EfficiencyDrill'
import { ScoringDrill } from './ScoringDrill'
import { YakuDictionary } from './YakuDictionary'

interface DrillsScreenProps {
  /** 이 단계의 문제집. 하나뿐이면 목록 없이 바로 그 문제집을 연다. */
  kinds: readonly DrillKind[]
  onBack(): void
}

const SCORED_DRILLS: Record<ScoredDrill, (props: { onAnswered(correct: boolean): void }) => ReactNode> = {
  efficiency: EfficiencyDrill,
  scoring: ScoringDrill,
  danger: DangerDrill,
}

export function DrillBody({ kind, onAnswered }: { kind: DrillKind; onAnswered(drill: ScoredDrill, correct: boolean): void }) {
  if (kind === 'yaku') return <YakuDictionary />
  const Drill = SCORED_DRILLS[kind]
  return (
    <div className={styles.panel}>
      <Drill onAnswered={(correct) => onAnswered(kind, correct)} />
    </div>
  )
}

/** 문제집 목록과 각 문제집. 맞힌 수는 이 화면 안에서만 센다(저장하지 않는다). */
export function DrillsScreen({ kinds, onBack }: DrillsScreenProps) {
  const only = kinds.length === 1 ? (kinds[0] ?? null) : null
  const [open, setOpen] = useState<DrillKind | null>(only)
  // 문제집이 하나뿐이면 돌아갈 목록이 없으니 곧장 단계 선택으로 간다.
  const atMenu = open === null || only !== null
  const [score, setScore] = useState<SessionScore>(EMPTY_SCORE)
  const record = (drill: ScoredDrill, correct: boolean) => setScore((current) => recordAnswer(current, drill, correct))
  const tally = open === null || open === 'yaku' ? null : score[open]
  return (
    <main className={styles.screen}>
      <header className={styles.header}>
        <h1 className={styles.headerTitle}>{open === null ? ko.drills.heading : ko.drills.menu[open].name}</h1>
        {tally !== null && <span className={styles.score}>{ko.drills.score(tally.correct, tally.solved)}</span>}
        <button type="button" className={buttons.button} onClick={atMenu ? onBack : () => setOpen(null)}>
          {atMenu ? ko.drills.backToLevels : ko.drills.backToMenu}
        </button>
      </header>
      {open === null ? (
        <>
          <p className={styles.intro}>{ko.drills.intro}</p>
          <DrillMenu kinds={kinds} score={score} onOpen={setOpen} />
        </>
      ) : (
        <DrillBody kind={open} onAnswered={record} />
      )}
    </main>
  )
}
