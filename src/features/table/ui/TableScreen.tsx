import { useMemo, useState } from 'react'
import { finalStandings, type MatchState, type Standing } from '../../../engine/game/match'
import type { Seat } from '../../../engine/game/types'
import { ko } from '../../../shared/i18n/ko'
import { MeldRow } from '../../../shared/ui/meld/MeldRow'
import { toRuleSet, type MatchOptions } from '../../home'
import { DrawDialog, WinDialog, type RoundEndControls } from '../../result'
import { ReviewOverlay, roundIndexOf, type MatchRecord } from '../../review'
import { TeachPanel, useTeachNotes } from '../../teach'
import { actionChoices } from '../model/actionChoices'
import { useCallBubbles } from '../model/callBubbles'
import { finishedMatch, roundEndStep } from '../model/roundEnd'
import { useHandChoices } from '../model/useHandChoices'
import { useMatch } from '../model/useMatch'
import { useTurnTimer } from '../model/useTurnTimer'
import { ActionBar } from './ActionBar'
import { AiStatusNotice } from './AiStatusNotice'
import { CallBubbles } from './CallBubbles'
import { CenterPanel } from './CenterPanel'
import { HandView } from './HandView'
import { OpponentSeat, type OpponentSeatNumber } from './OpponentSeat'
import { Pond } from './Pond'
import styles from './TableScreen.module.css'
import { TurnTimerBadge } from './TurnTimerBadge'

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

interface TableScreenProps {
  options: MatchOptions
  onMatchEnd(standings: Standing[], record: MatchRecord): void
}

/** 국 결과 창. 화료와 유국은 보여 줄 것이 달라 창을 나눈다. */
function RoundEndDialog({ match, controls, teach }: { match: MatchState; controls: RoundEndControls; teach: boolean }) {
  if (match.round.result?.type === 'win') return <WinDialog match={match} controls={controls} teach={teach} />
  return <DrawDialog match={match} controls={controls} teach={teach} />
}

export function TableScreen({ options, onMatchEnd }: TableScreenProps) {
  const { match, view, act, proceed, chooseStop, aiStatus, retryAi, record } = useMatch(options)
  const [reviewing, setReviewing] = useState(false)
  // 국이 끝났을 때만 만든다. 다음 걸음을 미리 보는 판정은 끝난 국에서만 할 수 있다.
  const endControls = (): RoundEndControls => ({
    step: roundEndStep(match),
    onProceed: proceed,
    onChooseStop: chooseStop,
    onShowStandings: () => onMatchEnd(finalStandings(finishedMatch(match)), record()),
    onReview: () => setReviewing(true),
  })
  const hand = useHandChoices(view, act)
  const rules = useMemo(() => toRuleSet(options), [options])
  const teach = useTeachNotes(view, rules, options.teach)
  const bubbles = useCallBubbles(view)
  const secondsLeft = useTurnTimer(view, act, options.timeLimit)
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
      </section>
      <section className={styles.myHand}>
        <HandView
          hand={view.hand}
          drawn={view.drawn}
          enabledIds={hand.enabledIds}
          onDiscard={hand.discard}
          grouped={options.teach}
          recommendedId={teach.recommendedId}
        />
        <MeldRow melds={view.melds[view.seat]} size="md" />
      </section>
      <TeachPanel notes={teach.notes} />
      <CallBubbles bubbles={bubbles} />
      <footer className={styles.footer}>
        <TurnTimerBadge seconds={secondsLeft} />
        <ActionBar choices={actionChoices(view)} hand={hand} onAct={act} />
        <AiStatusNotice status={aiStatus} onRetry={retryAi} />
      </footer>
      {round.phase === 'ended' && <RoundEndDialog match={match} controls={endControls()} teach={options.teach} />}
      {reviewing && round.phase === 'ended' && (
        <ReviewOverlay record={record()} initialRound={roundIndexOf(match)} onClose={() => setReviewing(false)} />
      )}
    </main>
  )
}
