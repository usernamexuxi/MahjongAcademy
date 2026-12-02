import { useId } from 'react'
import type { MatchState } from '../../../engine/game/match'
import { ko } from '../../../shared/i18n/ko'
import { DeltaList } from './DeltaList'
import styles from './Dialog.module.css'
import { RoundEndActions, type RoundEndControls } from './RoundEndActions'
import { WinDetail } from './WinDetail'

interface WinDialogProps {
  match: MatchState
  controls: RoundEndControls
}

export function WinDialog({ match, controls }: WinDialogProps) {
  const titleId = useId()
  const result = match.round.result
  if (result?.type !== 'win') throw new Error('화료로 끝나지 않은 국에 화료 창을 열었습니다')

  return (
    <div className={styles.backdrop}>
      <section className={styles.dialog} role="dialog" aria-modal="true" aria-labelledby={titleId}>
        <h2 id={titleId} className={styles.title}>
          {ko.result.outcome.win}
        </h2>
        {result.wins.map((win) => (
          <WinDetail key={win.seat} match={match} win={win} />
        ))}
        <DeltaList deltas={result.deltas} scores={match.round.scores} />
        <RoundEndActions match={match} controls={controls} />
      </section>
    </div>
  )
}
