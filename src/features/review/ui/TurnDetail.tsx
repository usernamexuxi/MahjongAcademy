import { ko } from '../../../shared/i18n/ko'
import { groupHand } from '../../../shared/lib/handGroups'
import { withOccurrenceKeys } from '../../../shared/lib/occurrenceKeys'
import { MeldRow } from '../../../shared/ui/meld/MeldRow'
import { TileFace } from '../../../shared/ui/tile/TileFace'
import { turnLines, verdictOf } from '../model/reviewLines'
import type { TurnReview } from '../model/reviewTypes'
import styles from './Review.module.css'

const VERDICT_CLASS = { same: styles.same, different: styles.different, unjudged: styles.unjudged, timedOut: styles.unjudged }

const ROLE_LABEL = { set: ko.teach.handGroups.set, pair: ko.teach.handGroups.pair, rest: null }

/** 그때의 손을 몸통·머리로 묶어 보여 주고, 내가 버린 패를 강조한다. */
function HandAtTurn({ turn }: { turn: TurnReview }) {
  const { view } = turn.decision
  const discardedId = turn.type === 'discard' ? turn.tile.id : null
  return (
    <div className={styles.hand} aria-label={ko.review.hand}>
      {groupHand(view.hand).map((group) => (
        <figure key={group.key} className={styles.group}>
          <div className={styles.tiles}>
            {group.tiles.map((tile) => (
              <TileFace key={tile.id} kind={tile.kind} red={tile.red} size="sm" highlight={tile.id === discardedId} />
            ))}
          </div>
          {ROLE_LABEL[group.role] !== null && <figcaption>{ROLE_LABEL[group.role]}</figcaption>}
        </figure>
      ))}
      {view.melds[view.seat].length > 0 && <MeldRow melds={view.melds[view.seat]} size="sm" />}
    </div>
  )
}

export function TurnDetail({ turn }: { turn: TurnReview }) {
  const verdict = verdictOf(turn)
  const target = turn.decision.view.callTarget
  return (
    <div className={styles.turn}>
      <p className={`${styles.verdict} ${VERDICT_CLASS[verdict]}`}>{ko.review.verdict[verdict]}</p>
      <HandAtTurn turn={turn} />
      {turn.type === 'call' && target !== null && (
        <div className={styles.target}>
          <TileFace kind={target.tile.kind} red={target.tile.red} size="sm" highlight />
        </div>
      )}
      <ul className={styles.lines}>
        {withOccurrenceKeys(turnLines(turn), (line) => line).map(({ key, item }) => (
          <li key={key}>{item}</li>
        ))}
      </ul>
    </div>
  )
}
