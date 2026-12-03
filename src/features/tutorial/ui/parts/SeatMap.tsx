import { ko } from '../../../../shared/i18n/ko'
import type { SeatDirection } from '../../content/types'
import styles from './TableMap.module.css'

const [me, right, across, left] = ko.table.seatNames

const SEATS: readonly { direction: SeatDirection | 'me'; name: string; area: string | undefined }[] = [
  { direction: 'across', name: across, area: styles.top },
  { direction: 'left', name: left, area: styles.left },
  { direction: 'right', name: right, area: styles.right },
  { direction: 'me', name: me, area: styles.hand },
]

interface SeatMapProps {
  /** 패를 버린 사람. 그 자리를 강조한다. */
  from?: SeatDirection
}

/** 누가 상가·대면·하가인지 보여 주는 네 자리 그림. 실제 대국 화면과 같은 배치다. */
export function SeatMap({ from }: SeatMapProps) {
  return (
    <figure className={styles.seats} aria-label={ko.tutorial.lessons.screen.seatMapLabel}>
      {SEATS.map(({ direction, name, area }) => (
        <div key={direction} className={`${styles.region} ${area ?? ''} ${direction === from ? styles.discarder : ''}`}>
          <strong>{name}</strong>
          {direction === from && <span>{ko.tutorial.discarderMark}</span>}
        </div>
      ))}
    </figure>
  )
}
