import { ko } from '../../../shared/i18n/ko'
import buttons from '../../../shared/ui/buttons.module.css'
import styles from './Dialog.module.css'

/**
 * 국 결과 창이 보여 줄 버튼 묶음. 다음 국 / 화료중지(끝내기·계속) / 최종 결과.
 * 국을 넘기기 전에 정해서, 대국이 끝나는 국이면 다음 국을 거치지 않고 바로 최종 결과를 보여 준다.
 */
export type RoundEndStep = 'nextRound' | 'agariyame' | 'finished'

/** 국 결과 창에서 사람이 고를 수 있는 다음 걸음. */
export interface RoundEndControls {
  step: RoundEndStep
  onProceed(): void
  /** 오라스 화료중지(사람이 친일 때). end 면 대국을 끝낸다. */
  onChooseStop(end: boolean): void
  onShowStandings(): void
  /** 끝난 국을 복기한다. 없으면 버튼을 보이지 않는다. */
  onReview?(): void
}

interface RoundEndActionsProps {
  controls: RoundEndControls
}

// 창이 열리거나 고를 것이 바뀌면 키보드 사용자가 바로 누를 수 있게 주 버튼으로 초점을 옮긴다.
function focusOnMount(button: HTMLButtonElement | null): void {
  button?.focus()
}

const PRIMARY = `${buttons.button} ${buttons.primary}`

function ReviewButton({ controls }: RoundEndActionsProps) {
  if (controls.onReview === undefined) return null
  return (
    <div className={styles.actions}>
      <button type="button" className={buttons.button} onClick={controls.onReview}>
        {ko.review.openRound}
      </button>
    </div>
  )
}

export function RoundEndActions({ controls }: RoundEndActionsProps) {
  return (
    <>
      <StepActions controls={controls} />
      <ReviewButton controls={controls} />
    </>
  )
}

function StepActions({ controls }: RoundEndActionsProps) {
  if (controls.step === 'finished') {
    return (
      <div className={styles.actions}>
        <p className={styles.notice}>{ko.result.matchFinished}</p>
        <button type="button" ref={focusOnMount} className={PRIMARY} onClick={controls.onShowStandings}>
          {ko.result.showStandings}
        </button>
      </div>
    )
  }
  if (controls.step === 'agariyame') {
    // 계속을 기본 초점으로 둔다. 끝내기는 되돌릴 수 없고, 계속하면 다음 국에서 다시 고를 수 있다.
    return (
      <div className={styles.actions}>
        <p className={styles.notice}>{ko.result.agariyameQuestion}</p>
        <button type="button" className={buttons.button} onClick={() => controls.onChooseStop(true)}>
          {ko.result.agariyameEnd}
        </button>
        <button type="button" ref={focusOnMount} className={PRIMARY} onClick={() => controls.onChooseStop(false)}>
          {ko.result.agariyameContinue}
        </button>
      </div>
    )
  }
  return (
    <div className={styles.actions}>
      <button type="button" ref={focusOnMount} className={PRIMARY} onClick={controls.onProceed}>
        {ko.result.nextRound}
      </button>
    </div>
  )
}
