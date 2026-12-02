import { ko } from '../../../shared/i18n/ko'
import type { AiStatus } from '../model/useAiTurns'
import styles from './AiStatusNotice.module.css'
import buttons from '../../../shared/ui/buttons.module.css'

interface AiStatusNoticeProps {
  status: AiStatus
  onRetry(): void
}

export function AiStatusNotice({ status, onRetry }: AiStatusNoticeProps) {
  if (status === 'error') {
    return (
      <div className={styles.error} role="alert">
        <p>{ko.table.aiError}</p>
        <button type="button" className={buttons.button} onClick={onRetry}>
          {ko.table.retry}
        </button>
      </div>
    )
  }
  // 자리를 미리 잡아 두어 생각 중 문구가 나타났다 사라질 때 탁자가 흔들리지 않게 한다.
  return (
    <p className={styles.status} role="status">
      {status === 'thinking' ? ko.table.aiThinking : ''}
    </p>
  )
}
