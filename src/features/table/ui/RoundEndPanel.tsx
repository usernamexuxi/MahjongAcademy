import type { MatchState } from '../../../engine/game/match'
import { SEATS } from '../../../engine/game/roundSetup'
import type { RoundResult } from '../../../engine/game/types'
import { ko } from '../../../shared/i18n/ko'
import buttons from './buttons.module.css'
import styles from './RoundEndPanel.module.css'

interface RoundEndPanelProps {
  match: MatchState
  onProceed(): void
  onChooseStop(end: boolean): void
}

function signed(delta: number): string {
  return delta > 0 ? `+${delta}` : String(delta)
}

function Outcome({ result }: { result: RoundResult }) {
  return (
    <>
      <p className={styles.title}>{ko.table.outcome[result.type]}</p>
      {result.type === 'win' && (
        <ul className={styles.list}>
          {result.wins.map((win) => (
            <li key={win.seat}>
              {ko.table.seatNames[win.seat]} {win.from === null ? ko.table.winBy.tsumo : ko.table.winBy.ron}
            </li>
          ))}
        </ul>
      )}
      <ul className={styles.list}>
        {SEATS.map((seat) => (
          <li key={seat}>
            {ko.table.seatNames[seat]} {signed(result.deltas[seat])}
          </li>
        ))}
      </ul>
    </>
  )
}

/** 국이 끝났을 때의 최소 안내. 화료·유국 풀이 창은 다음 작업에서 이것을 대신한다. */
export function RoundEndPanel({ match, onProceed, onChooseStop }: RoundEndPanelProps) {
  const result = match.round.result
  if (result === null) throw new Error('끝난 국에 결과가 없습니다')

  return (
    <div className={styles.panel} role="dialog" aria-label={ko.table.outcome[result.type]}>
      <Outcome result={result} />
      {match.finished && <p className={styles.title}>{ko.table.matchFinished}</p>}
      {match.awaitingAgariyame && (
        <div className={styles.buttons}>
          <p>{ko.table.agariyameQuestion}</p>
          <button type="button" className={buttons.button} onClick={() => onChooseStop(true)}>
            {ko.table.agariyameEnd}
          </button>
          <button type="button" className={buttons.button} onClick={() => onChooseStop(false)}>
            {ko.table.agariyameContinue}
          </button>
        </div>
      )}
      {!match.finished && !match.awaitingAgariyame && (
        <button type="button" className={`${buttons.button} ${buttons.primary}`} onClick={onProceed}>
          {ko.table.nextRound}
        </button>
      )}
    </div>
  )
}
