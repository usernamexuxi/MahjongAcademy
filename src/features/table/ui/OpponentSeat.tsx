import type { PlayerView } from '../../../engine/game/view'
import { ko } from '../../../shared/i18n/ko'
import { TileFace } from '../../../shared/ui/tile/TileFace'
import { MeldRow } from './MeldRow'
import styles from './OpponentSeat.module.css'
import { Pond } from './Pond'

export type OpponentSeatNumber = 1 | 2 | 3

interface OpponentSeatProps {
  seat: OpponentSeatNumber
  view: PlayerView
  /** 손패는 장수만 보여 준다. id 는 목록 key 로만 쓰고 패 종류는 화면에 내보내지 않는다. */
  handIds: readonly number[]
}

// 나(0)의 하가는 오른쪽, 대면은 위, 상가는 왼쪽이다.
const POSITION_CLASS: Record<OpponentSeatNumber, string | undefined> = {
  1: styles.right,
  2: styles.top,
  3: styles.left,
}

const FACEDOWN_KIND = 0

export function OpponentSeat({ seat, view, handIds }: OpponentSeatProps) {
  return (
    <section className={`${styles.seat} ${POSITION_CLASS[seat]}`} aria-label={ko.table.seatNames[seat]}>
      <div className={styles.handRow}>
        <div className={styles.hidden}>
          {handIds.map((id) => (
            <TileFace key={id} kind={FACEDOWN_KIND} size="sm" facedown />
          ))}
        </div>
        <MeldRow melds={view.melds[seat]} size="sm" />
      </div>
      <Pond entries={view.ponds[seat]} highlightId={view.callTarget?.tile.id ?? null} />
    </section>
  )
}
