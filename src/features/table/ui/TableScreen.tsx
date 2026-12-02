import type { MatchState } from '../../../engine/game/match'
import type { Seat } from '../../../engine/game/types'
import { ko } from '../../../shared/i18n/ko'
import type { MatchOptions } from '../../home'
import { actionChoices } from '../model/actionChoices'
import { useHandChoices } from '../model/useHandChoices'
import { useMatch } from '../model/useMatch'
import { ActionBar } from './ActionBar'
import { AiStatusNotice } from './AiStatusNotice'
import { CenterPanel } from './CenterPanel'
import { HandView } from './HandView'
import { MeldRow } from './MeldRow'
import { OpponentSeat, type OpponentSeatNumber } from './OpponentSeat'
import { Pond } from './Pond'
import { RoundEndPanel } from './RoundEndPanel'
import styles from './TableScreen.module.css'

const OPPONENTS: readonly OpponentSeatNumber[] = [1, 2, 3]

/** 가운데 판의 3×3 칸에 네 자리 버림패를 둔다. 각 자리 앞쪽 칸이다. */
const BOARD_PONDS: readonly { seat: Seat; area: string | undefined }[] = [
  { seat: 2, area: styles.topPond },
  { seat: 3, area: styles.leftPond },
  { seat: 1, area: styles.rightPond },
  { seat: 0, area: styles.myPond },
]

/** 화면 시험 스크립트가 기다릴 수 있게 대국 단계를 속성으로 드러낸다. */
function matchStatus(match: MatchState): 'playing' | 'agariyame' | 'finished' {
  if (match.finished) return 'finished'
  return match.awaitingAgariyame ? 'agariyame' : 'playing'
}

export function TableScreen({ options }: { options: MatchOptions }) {
  const { match, view, act, proceed, chooseStop, aiStatus, retryAi } = useMatch(options)
  const hand = useHandChoices(view, act)
  const round = match.round
  const highlightId = view.callTarget?.tile.id ?? null

  return (
    <main
      className={styles.table}
      aria-label={ko.app.title}
      data-phase={round.phase}
      data-ai-status={aiStatus}
      data-match={matchStatus(match)}
    >
      {OPPONENTS.map((seat) => (
        <OpponentSeat key={seat} seat={seat} view={view} handIds={round.players[seat].hand.map((tile) => tile.id)} />
      ))}
      <section className={styles.board}>
        {BOARD_PONDS.map(({ seat, area }) => (
          <div key={seat} className={area}>
            <Pond entries={view.ponds[seat]} highlightId={highlightId} />
          </div>
        ))}
        <div className={styles.center}>
          <CenterPanel match={match} view={view} />
        </div>
        {round.phase === 'ended' && (
          <div className={styles.overlay}>
            <RoundEndPanel match={match} onProceed={proceed} onChooseStop={chooseStop} />
          </div>
        )}
      </section>
      <section className={styles.myHand}>
        <HandView hand={view.hand} drawn={view.drawn} enabledIds={hand.enabledIds} onDiscard={hand.discard} />
        <MeldRow melds={view.melds[view.seat]} size="md" />
      </section>
      <footer className={styles.footer}>
        <ActionBar choices={actionChoices(view)} hand={hand} onAct={act} />
        <AiStatusNotice status={aiStatus} onRetry={retryAi} />
      </footer>
    </main>
  )
}
