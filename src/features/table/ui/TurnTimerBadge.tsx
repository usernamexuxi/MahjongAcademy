import { ko } from '../../../shared/i18n/ko'
import styles from './TurnTimerBadge.module.css'

/** 몇 초 남았을 때부터 눈에 띄게 바꾸는지. 시간이 다 되기 전에 알아챌 만큼만 일찍. */
const HURRY_SECONDS = 3

/** 시간 잴 차례가 아니면 그리지 않는다. 매초 읽어 주면 시끄러워 role=timer(기본 off)로 둔다. */
export function TurnTimerBadge({ seconds }: { seconds: number | null }) {
  if (seconds === null) return null
  return (
    <p className={styles.badge} role="timer" aria-label={ko.practice.timer.label} data-hurry={seconds <= HURRY_SECONDS}>
      {ko.practice.timer.left(seconds)}
    </p>
  )
}
