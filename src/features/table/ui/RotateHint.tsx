import { ko } from '../../../shared/i18n/ko'
import styles from './RotateHint.module.css'

/**
 * 폰을 세로로 들면 판이 화면 밖으로 잘리므로 가로로 돌려 달라고 덮어 알린다. 보일지는 CSS 가 화면 방향·폭으로
 * 정한다(돌리는 순간 바로 사라지게 JS 없이).
 */
export function RotateHint() {
  return (
    <div className={styles.hint} role="note">
      <p className={styles.icon} aria-hidden="true">
        ⟳
      </p>
      <p className={styles.title}>{ko.table.rotate.title}</p>
      <p>{ko.table.rotate.text}</p>
    </div>
  )
}
