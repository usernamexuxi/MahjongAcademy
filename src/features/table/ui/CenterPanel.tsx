import { seatWindOf } from '../../../engine/game/legal'
import type { MatchState } from '../../../engine/game/match'
import { SEATS } from '../../../engine/game/roundSetup'
import type { PlayerView } from '../../../engine/game/view'
import { ko } from '../../../shared/i18n/ko'
import { withOccurrenceKeys } from '../../../shared/lib/occurrenceKeys'
import { TileFace } from '../../../shared/ui/tile/TileFace'
import styles from './CenterPanel.module.css'

interface CenterPanelProps {
  match: MatchState
  view: PlayerView
}

export function CenterPanel({ match, view }: CenterPanelProps) {
  const round = match.round
  return (
    <div className={styles.panel}>
      <div className={styles.info}>
        <p className={styles.round}>{ko.table.round(match.roundWind, match.roundNumber)}</p>
        <dl className={styles.counters}>
          <dt title={ko.table.honba}>{ko.table.honba}</dt>
          <dd>{view.honba}</dd>
          <dt title={ko.table.riichiSticks}>{ko.table.riichiSticks}</dt>
          <dd>{view.riichiSticks}</dd>
          <dt title={ko.table.wallRemaining}>{ko.table.wallRemaining}</dt>
          <dd data-testid="wall-remaining">{view.wallRemaining}</dd>
        </dl>
        <span title={ko.table.doraIndicators}>{ko.table.doraIndicators}</span>
        <div className={styles.dora}>
          {withOccurrenceKeys(view.doraIndicators, (kind) => kind).map(({ key, item }) => (
            <TileFace key={key} kind={item} size="sm" />
          ))}
        </div>
      </div>
      <ul className={styles.scores}>
        {SEATS.map((seat) => (
          <li key={seat} className={round.turn === seat ? styles.turn : undefined}>
            <span>{ko.table.seatNames[seat]}</span>
            <span title={ko.tile(seatWindOf(round, seat))}>{ko.tile(seatWindOf(round, seat))}</span>
            <span>{view.scores[seat]}</span>
            {view.riichi[seat] !== 'none' && <span className={styles.riichi}>{ko.table.riichiMark}</span>}
          </li>
        ))}
      </ul>
    </div>
  )
}
