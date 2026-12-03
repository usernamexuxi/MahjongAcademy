import { useState } from 'react'
import { ko } from '../../../shared/i18n/ko'
import buttons from '../../../shared/ui/buttons.module.css'
import { DealerStep } from './DealerStep'
import { DealStep } from './DealStep'
import { SeatStep } from './SeatStep'
import { SticksStep } from './SticksStep'
import styles from './TableProcedure.module.css'

export type ProcedureStep = keyof typeof ko.practice.steps

/** 실제 판에서 일어나는 순서 그대로. */
const STEPS: readonly ProcedureStep[] = ['seat', 'dealer', 'deal', 'sticks']

function StepBody({ step }: { step: ProcedureStep }) {
  switch (step) {
    case 'seat':
      return <SeatStep />
    case 'dealer':
      return <DealerStep />
    case 'deal':
      return <DealStep />
    case 'sticks':
      return <SticksStep />
  }
}

/** 6단계 대인전 연습: 실제 테이블 진행을 한 단계씩 따라 해 본다. 진행은 저장하지 않는다. */
export function TableProcedureScreen({ onBack }: { onBack(): void }) {
  const [open, setOpen] = useState<ProcedureStep | null>(null)
  return (
    <main className={styles.screen}>
      <header className={styles.header}>
        <h1 className={styles.headerTitle}>{open === null ? ko.practice.title : ko.practice.steps[open].name}</h1>
        <button type="button" className={buttons.button} onClick={open === null ? onBack : () => setOpen(null)}>
          {open === null ? ko.practice.back : ko.practice.stepsLabel}
        </button>
      </header>
      {open === null ? (
        <>
          <p className={styles.intro}>{ko.practice.intro}</p>
          <ol className={styles.menu} aria-label={ko.practice.stepsLabel}>
            {STEPS.map((step) => (
              <li key={step} className={styles.menuItem}>
                <span className={styles.menuText}>
                  <strong>{ko.practice.steps[step].name}</strong>
                  <span>{ko.practice.steps[step].text}</span>
                </span>
                <button type="button" className={`${buttons.button} ${buttons.primary}`} onClick={() => setOpen(step)}>
                  {ko.practice.start}
                </button>
              </li>
            ))}
          </ol>
        </>
      ) : (
        <StepBody step={open} />
      )}
    </main>
  )
}
