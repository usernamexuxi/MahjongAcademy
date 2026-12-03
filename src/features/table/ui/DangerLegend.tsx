import type { DangerTier } from '../../../ai/danger'
import { ko } from '../../../shared/i18n/ko'
import handStyles from './HandView.module.css'
import styles from './DangerLegend.module.css'

const TIERS: readonly DangerTier[] = ['safe', 'low', 'mid', 'high']

/** 위험패 표시의 범례 한 줄: 누구 기준인지와 네 단계의 표지·이름. */
export function DangerLegend({ legend }: { legend: string }) {
  return (
    <p className={styles.legend}>
      <span>{legend}</span>
      {TIERS.map((tier) => (
        <span key={tier} className={styles.item}>
          <span className={styles.chip}>
            <span className={handStyles.dangerBadge} data-tier={tier} aria-hidden="true">
              {ko.defense.badges[tier]}
            </span>
          </span>
          {ko.defense.tiers[tier]}
        </span>
      ))}
    </p>
  )
}
