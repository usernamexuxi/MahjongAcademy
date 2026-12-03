import { useState } from 'react'
import { createRng } from '../../../engine/tiles/rng'
import { ko } from '../../../shared/i18n/ko'
import buttons from '../../../shared/ui/buttons.module.css'
import { randomStickProblem } from '../model/stickProblems'
import { NO_STICKS, STARTING_STICKS, STICK_VALUES, sticksLeft, sticksTotal, withStick, type Sticks, type StickValue } from '../model/sticks'
import { Verdict } from './parts'
import { newSeed } from './seed'
import { paymentFeedback, stickProblemLines } from './stickProblemText'
import styles from './TableProcedure.module.css'

const text = ko.practice.sticks

interface StickButtonsProps {
  sticks: Sticks
  /** 낸 뒤에는 개수만 보여 주고 누를 수 없다. */
  locked: boolean
  /** 고른 점봉 칸은 0개인 종류를 감춘다. */
  hideEmpty?: boolean
  label(value: StickValue, count: number): string
  onPick(value: StickValue): void
}

function StickButtons({ sticks, locked, hideEmpty = false, label, onPick }: StickButtonsProps) {
  return (
    <ul className={styles.sticks}>
      {STICK_VALUES.filter((value) => !hideEmpty || sticks[value] > 0).map((value) => (
        <li key={value}>
          <button
            type="button"
            className={buttons.button}
            disabled={locked || sticks[value] === 0}
            aria-label={label(value, sticks[value])}
            onClick={() => onPick(value)}
          >
            {text.stick(value)} × {sticks[value]}
          </button>
        </li>
      ))}
    </ul>
  )
}

/** 화료·리치 상황을 보고 처음 점봉(25,000점) 중에서 낼 점봉을 직접 고른다. */
export function SticksStep() {
  const [seed, setSeed] = useState(newSeed)
  const [tray, setTray] = useState<Sticks>(NO_STICKS)
  const [paid, setPaid] = useState(false)
  const problem = randomStickProblem(createRng(seed))
  const stock = sticksLeft(STARTING_STICKS, tray)
  const traySum = sticksTotal(tray)
  const next = () => {
    setSeed(newSeed())
    setTray(NO_STICKS)
    setPaid(false)
  }
  return (
    <div className={styles.panel}>
      <p className={styles.note}>{text.start}</p>
      {stickProblemLines(problem).map((line) => (
        <p key={line}>{line}</p>
      ))}
      <p className={styles.prompt}>{text.question}</p>
      <section className={styles.stickGroup}>
        <h3>{text.stockLabel}</h3>
        <StickButtons sticks={stock} locked={paid} label={text.add} onPick={(value) => setTray(withStick(tray, value, 1))} />
      </section>
      <section className={styles.stickGroup}>
        <h3>{text.trayLabel}</h3>
        <p aria-live="polite">{traySum === 0 ? text.emptyTray : text.traySum(traySum)}</p>
        <StickButtons sticks={tray} locked={paid} hideEmpty label={(value) => text.remove(value)} onPick={(value) => setTray(withStick(tray, value, -1))} />
      </section>
      {!paid ? (
        <div className={styles.row}>
          <button type="button" className={`${buttons.button} ${buttons.primary}`} disabled={traySum === 0} onClick={() => setPaid(true)}>
            {text.pay}
          </button>
          <button type="button" className={buttons.button} disabled={traySum === 0} onClick={() => setTray(NO_STICKS)}>
            {text.clear}
          </button>
        </div>
      ) : (
        <>
          <Verdict correct={traySum === problem.amount}>
            <p>{paymentFeedback(traySum, problem.amount)}</p>
            {traySum !== problem.amount && <p>{text.owed(problem.amount)}</p>}
          </Verdict>
          <button type="button" className={`${buttons.button} ${buttons.primary}`} onClick={next}>
            {ko.practice.next}
          </button>
        </>
      )}
    </div>
  )
}
