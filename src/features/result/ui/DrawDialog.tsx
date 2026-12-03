import { useId } from 'react'
import type { MatchState } from '../../../engine/game/match'
import { SEATS } from '../../../engine/game/roundSetup'
import type { RoundState, Seat } from '../../../engine/game/types'
import { ko } from '../../../shared/i18n/ko'
import { withOccurrenceKeys } from '../../../shared/lib/occurrenceKeys'
import { drawTitle, type DrawResult } from '../model/drawTitle'
import { teachDraw } from '../model/teachDraw'
import { revealedHand } from '../model/revealedHand'
import { DeltaList } from './DeltaList'
import styles from './Dialog.module.css'
import { HandTiles } from './HandTiles'
import { RoundEndActions, type RoundEndControls } from './RoundEndActions'

interface DrawDialogProps {
  match: MatchState
  controls: RoundEndControls
  /** 초보 단계: 맨 위에 왜 끝났고 누가 점수를 주고받는지 쉬운 말로 적는다. */
  teach?: boolean
}

type Exhaustive = Extract<DrawResult, { type: 'exhaustive' }>

function seatList(seats: readonly Seat[]): string {
  return seats.map((seat) => ko.table.seatNames[seat]).join(', ')
}

/** 황패유국은 네 자리의 텐파이 여부를 밝히고 텐파이 자리는 손패를 공개한다. */
function TenpaiReveal({ round, result }: { round: RoundState; result: Exhaustive }) {
  return (
    <section className={styles.section}>
      {result.nagashi.length > 0 && <p className={styles.notice}>{`${ko.result.nagashi}: ${seatList(result.nagashi)}`}</p>}
      <ul className={styles.seats}>
        {SEATS.map((seat) => {
          const tenpai = result.tenpai.includes(seat)
          return (
            <li key={seat} className={styles.seatRow}>
              <span className={styles.seatName}>
                {ko.table.seatNames[seat]} · {tenpai ? ko.result.tenpai : ko.result.noten}
              </span>
              {tenpai && <HandTiles hand={revealedHand(round, seat)} />}
            </li>
          )
        })}
      </ul>
    </section>
  )
}

export function DrawDialog({ match, controls, teach = false }: DrawDialogProps) {
  const titleId = useId()
  const result = match.round.result
  if (result === null || result.type === 'win') throw new Error('유국으로 끝나지 않은 국에 유국 창을 열었습니다')

  return (
    <div className={styles.backdrop}>
      <section className={styles.dialog} role="dialog" aria-modal="true" aria-labelledby={titleId}>
        <h2 id={titleId} className={styles.title}>
          {drawTitle(result)}
        </h2>
        {teach &&
          withOccurrenceKeys(teachDraw(result, match.rules), (line) => line).map(({ key, item }) => (
            <p key={key} className={styles.summary}>
              {item}
            </p>
          ))}
        {result.type === 'exhaustive' && <TenpaiReveal round={match.round} result={result} />}
        <DeltaList deltas={result.deltas} scores={match.round.scores} />
        <RoundEndActions controls={controls} />
      </section>
    </div>
  )
}
