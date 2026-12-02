import { seatWindOf } from '../../../engine/game/legal'
import type { MatchState } from '../../../engine/game/match'
import { SEATS } from '../../../engine/game/roundSetup'
import type { PlayerView } from '../../../engine/game/view'
import type { TileKind } from '../../../engine/tiles/tile'
import { ko } from '../../../shared/i18n/ko'
import { TileFace } from '../../../shared/ui/tile/TileFace'
import styles from './CenterPanel.module.css'

interface CenterPanelProps {
  match: MatchState
  view: PlayerView
}

/** 같은 종류의 표시패가 둘일 수 있어 종류와 몇 번째인지로 key 를 만든다. 표시패는 뒤에만 붙으므로 안정적이다. */
function keyedKinds(kinds: readonly TileKind[]): { key: string; kind: TileKind }[] {
  return kinds.map((kind, position) => {
    const occurrence = kinds.slice(0, position).filter((earlier) => earlier === kind).length
    return { key: `${kind}#${occurrence}`, kind }
  })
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
          {keyedKinds(view.doraIndicators).map(({ key, kind }) => (
            <TileFace key={key} kind={kind} size="sm" />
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
