import type { MatchState } from '../../../engine/game/match'
import { ko } from '../../../shared/i18n/ko'
import buttons from '../../../shared/ui/buttons.module.css'
import styles from './Dialog.module.css'

/** 국 결과 창에서 사람이 고를 수 있는 다음 걸음. */
export interface RoundEndControls {
  onProceed(): void
  /** 오라스 화료중지(사람이 친일 때). end 면 대국을 끝낸다. */
  onChooseStop(end: boolean): void
  onShowStandings(): void
}

interface RoundEndActionsProps {
  match: MatchState
  controls: RoundEndControls
}

// 창이 열리거나 고를 것이 바뀌면 키보드 사용자가 바로 누를 수 있게 주 버튼으로 초점을 옮긴다.
function focusOnMount(button: HTMLButtonElement | null): void {
  button?.focus()
}

const PRIMARY = `${buttons.button} ${buttons.primary}`

export function RoundEndActions({ match, controls }: RoundEndActionsProps) {
  if (match.finished) {
    return (
      <div className={styles.actions}>
        <p className={styles.notice}>{ko.result.matchFinished}</p>
        <button type="button" ref={focusOnMount} className={PRIMARY} onClick={controls.onShowStandings}>
          {ko.result.showStandings}
        </button>
      </div>
    )
  }
  if (match.awaitingAgariyame) {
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
