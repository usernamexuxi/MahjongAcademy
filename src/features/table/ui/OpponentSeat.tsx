import type { Personality } from '../../../ai/personality'
import type { PlayerView } from '../../../engine/game/view'
import { ko } from '../../../shared/i18n/ko'
import { TileFace } from '../../../shared/ui/tile/TileFace'
import { MeldRow } from '../../../shared/ui/meld/MeldRow'
import styles from './OpponentSeat.module.css'

export type OpponentSeatNumber = 1 | 2 | 3

interface OpponentSeatProps {
  seat: OpponentSeatNumber
  view: PlayerView
  /** 손패는 장수만 보여 준다. id 는 목록 key 로만 쓰고 패 종류는 화면에 내보내지 않는다. */
  handIds: readonly number[]
  /** 사람다운 AI 의 성격. 습관을 읽어 볼 수 있게 자리 옆에 작게 적는다. 없으면 null. */
  personality: Personality | null
}

// 나(0)의 하가는 오른쪽, 대면은 위, 상가는 왼쪽이다. 버림패는 TableScreen 이 가운데 판에 따로 놓는다.
const POSITION_CLASS: Record<OpponentSeatNumber, string | undefined> = {
  1: styles.right,
  2: styles.top,
  3: styles.left,
}

const FACEDOWN_KIND = 0

export function OpponentSeat({ seat, view, handIds, personality }: OpponentSeatProps) {
  // 좌우 자리는 세로 한 줄로 세워 가로 폭을 패 한 장 높이만큼만 쓴다(1024 폭에서 가운데 판 자리를 지킨다).
  const side = seat !== 2
  return (
    <section className={`${styles.seat} ${POSITION_CLASS[seat]}`} aria-label={ko.table.seatNames[seat]}>
      {personality !== null && <p className={styles.personality}>{ko.personality.label(ko.personality.names[personality])}</p>}
      <p className={styles.count}>{ko.table.handCount(handIds.length)}</p>
      <div className={styles.hidden}>
        {handIds.map((id) => (
          <TileFace key={id} kind={FACEDOWN_KIND} size="sm" facedown rotated={side} />
        ))}
      </div>
      <MeldRow melds={view.melds[seat]} size="sm" vertical={side} />
    </section>
  )
}
