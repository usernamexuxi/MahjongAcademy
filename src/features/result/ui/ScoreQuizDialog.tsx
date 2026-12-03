import { useId } from 'react'
import { ko } from '../../../shared/i18n/ko'
import buttons from '../../../shared/ui/buttons.module.css'
import type { ScoreQuiz } from '../model/scoreQuiz'
import styles from './Dialog.module.css'
import quizStyles from './ScoreQuizDialog.module.css'

const q = ko.hint.quiz

/** 결과 창 앞의 점수 맞혀 보기. picked 가 null 이면 아직 고르기 전이다. */
export interface ScoreQuizControls {
  quiz: ScoreQuiz
  picked: number | null
  onPick(points: number): void
  onSkip(): void
  onShowResult(): void
}

// 창이 열리거나 고른 뒤 다음 걸음이 바뀌면 키보드 사용자가 바로 누를 수 있게 그 버튼으로 초점을 옮긴다.
function focusOnMount(button: HTMLButtonElement | null): void {
  button?.focus()
}

function optionClass(option: number, controls: ScoreQuizControls): string | undefined {
  const { picked, quiz } = controls
  if (picked === null) return buttons.button
  if (option === quiz.answer) return `${buttons.button} ${quizStyles.correct}`
  return option === picked ? `${buttons.button} ${quizStyles.wrong}` : buttons.button
}

function Feedback({ controls }: { controls: ScoreQuizControls }) {
  const { picked, quiz } = controls
  if (picked === null) return null
  return (
    <div className={styles.actions}>
      <p className={styles.summary} aria-live="polite">
        {picked === quiz.answer ? q.correct(quiz.answer) : q.wrong(picked, quiz.answer)}
      </p>
      <button type="button" ref={focusOnMount} className={`${buttons.button} ${buttons.primary}`} onClick={controls.onShowResult}>
        {q.showResult}
      </button>
    </div>
  )
}

export function ScoreQuizDialog({ controls }: { controls: ScoreQuizControls }) {
  const titleId = useId()
  const answered = controls.picked !== null
  return (
    <div className={styles.backdrop}>
      <section className={styles.dialog} role="dialog" aria-modal="true" aria-labelledby={titleId}>
        <h2 id={titleId} className={styles.title}>
          {q.title}
        </h2>
        <p className={styles.notice}>{q.question}</p>
        <div className={quizStyles.options}>
          {controls.quiz.options.map((option, index) => (
            <button
              key={option}
              type="button"
              ref={index === 0 && !answered ? focusOnMount : undefined}
              className={optionClass(option, controls)}
              disabled={answered}
              onClick={() => controls.onPick(option)}
            >
              {q.option(option)}
            </button>
          ))}
        </div>
        {answered ? (
          <Feedback controls={controls} />
        ) : (
          <div className={styles.actions}>
            <button type="button" className={buttons.button} onClick={controls.onSkip}>
              {q.skip}
            </button>
          </div>
        )}
      </section>
    </div>
  )
}
