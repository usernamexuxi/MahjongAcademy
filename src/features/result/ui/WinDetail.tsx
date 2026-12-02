import type { MatchState } from '../../../engine/game/match'
import type { WinRecord } from '../../../engine/game/types'
import { ko } from '../../../shared/i18n/ko'
import { withOccurrenceKeys } from '../../../shared/lib/occurrenceKeys'
import { TileFace } from '../../../shared/ui/tile/TileFace'
import { winningHand } from '../model/revealedHand'
import { explainWin, type ExplanationRow } from '../model/winExplanation'
import styles from './Dialog.module.css'
import { HandTiles } from './HandTiles'

interface WinDetailProps {
  match: MatchState
  win: WinRecord
}

function headingOf(win: WinRecord): string {
  const seat = ko.table.seatNames[win.seat]
  if (win.from === null) return `${seat} ${ko.result.winBy.tsumo}`
  return `${seat} ${ko.result.winBy.ron} · ${ko.result.ronFrom(ko.table.seatNames[win.from])}`
}

function Rows({ rows, total }: { rows: readonly ExplanationRow[]; total?: string }) {
  return (
    <dl className={styles.rows}>
      {rows.map((row) => (
        <div key={row.key} className={styles.row}>
          <dt>{row.label}</dt>
          <dd>{row.value}</dd>
        </div>
      ))}
      {total !== undefined && (
        <div className={`${styles.row} ${styles.total}`}>
          <dt>{ko.result.fuTotal}</dt>
          <dd>{total}</dd>
        </div>
      )}
    </dl>
  )
}

/** 뒷도라 표시패는 국이 끝나야 열리는 정보라 화료 풀이에서만 보여 준다. */
function UraIndicators({ kinds }: { kinds: readonly number[] }) {
  if (kinds.length === 0) return null
  return (
    <div className={styles.indicators}>
      <span>{ko.result.uraIndicators}</span>
      {withOccurrenceKeys(kinds, (kind) => kind).map(({ key, item }) => (
        <TileFace key={key} kind={item} size="sm" />
      ))}
    </div>
  )
}

/** 화료 한 건의 풀이: 손패·화료패, 역과 도라, 부 내역, 판·부 → 점수. */
export function WinDetail({ match, win }: WinDetailProps) {
  const round = match.round
  const result = round.result
  if (result?.type !== 'win') throw new Error('화료로 끝나지 않은 국의 화료 풀이를 그리려 했습니다')
  const explained = explainWin(win, round.dealer, result.deltas[win.seat])
  const hand = winningHand(round, win)
  const heading = headingOf(win)

  return (
    <article className={styles.win} aria-label={heading}>
      <h3 className={styles.subheading}>{heading}</h3>
      {win.liable !== null && <p className={styles.notice}>{ko.result.liable(ko.table.seatNames[win.liable])}</p>}
      <HandTiles hand={hand} winTile={hand.winTile} />
      <div className={styles.columns}>
        <section className={styles.section}>
          <h4 className={styles.minorHeading}>{ko.result.yakuHeading}</h4>
          <Rows rows={explained.rows} />
          <UraIndicators kinds={win.uraIndicators} />
        </section>
        {explained.fu !== null && (
          <section className={styles.section}>
            <h4 className={styles.minorHeading}>{ko.result.fuHeading}</h4>
            <Rows rows={explained.fu.items} total={explained.fu.total} />
          </section>
        )}
      </div>
      <p className={styles.points}>{explained.pointsLine}</p>
      {explained.bonusLine !== null && <p className={styles.notice}>{explained.bonusLine}</p>}
    </article>
  )
}
