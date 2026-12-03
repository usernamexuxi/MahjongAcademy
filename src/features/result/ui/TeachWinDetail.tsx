import type { MatchState } from '../../../engine/game/match'
import type { WinRecord } from '../../../engine/game/types'
import { ko } from '../../../shared/i18n/ko'
import { withOccurrenceKeys } from '../../../shared/lib/occurrenceKeys'
import { winningHand } from '../model/revealedHand'
import { teachWin, type MeaningRow } from '../model/teachWin'
import { explainWin } from '../model/winExplanation'
import { winGroups } from '../model/winGroups'
import styles from './Dialog.module.css'
import { HandGroups } from './HandGroups'
import { Rows } from './Rows'
import { headingOf, UraIndicators } from './WinDetail'

interface TeachWinDetailProps {
  match: MatchState
  win: WinRecord
}

function Lines({ lines, className }: { lines: readonly string[]; className: string | undefined }) {
  return withOccurrenceKeys(lines, (line) => line).map(({ key, item }) => (
    <p key={key} className={className}>
      {item}
    </p>
  ))
}

function MeaningRows({ rows }: { rows: readonly MeaningRow[] }) {
  return (
    <dl className={styles.meanings}>
      {rows.map((row) => (
        <div key={row.key} className={styles.meaningRow}>
          <dt>
            {row.label} <span className={styles.han}>{row.value}</span>
          </dt>
          {row.meaning !== null && <dd>{row.meaning}</dd>}
        </div>
      ))}
    </dl>
  )
}

/**
 * 초보 단계 화료 풀이: 맨 위에 누가·어떻게·누가 내는지 한 줄, 몸통·머리로 나눈 손, 역마다 뜻, 쉬운 말 점수.
 * 부 계산표와 원래의 판·부 줄은 「자세히 보기」 안에 접어 둔다.
 */
export function TeachWinDetail({ match, win }: TeachWinDetailProps) {
  const round = match.round
  const result = round.result
  if (result?.type !== 'win') throw new Error('화료로 끝나지 않은 국의 화료 풀이를 그리려 했습니다')
  const explained = explainWin(win, round.dealer, result.deltas[win.seat])
  const taught = teachWin(win, explained, { dealer: round.dealer, rules: round.rules })
  const hand = winningHand(round, win)
  const heading = headingOf(win)

  return (
    <article className={styles.win} aria-label={heading}>
      <h3 className={styles.subheading}>{heading}</h3>
      <Lines lines={taught.summary} className={styles.summary} />
      <HandGroups groups={winGroups(hand, win.score.yaku.map((yaku) => yaku.id))} melds={hand.melds} winTileId={hand.winTile.id} />
      <section className={styles.section}>
        <h4 className={styles.minorHeading}>{ko.result.yakuHeading}</h4>
        <MeaningRows rows={taught.rows} />
      </section>
      <Lines lines={taught.points} className={styles.notice} />
      <details className={styles.details}>
        <summary>{ko.teach.result.details}</summary>
        {explained.fu !== null && <Rows rows={explained.fu.items} total={explained.fu.total} />}
        <UraIndicators kinds={win.uraIndicators} />
        <p className={styles.points}>{explained.pointsLine}</p>
      </details>
    </article>
  )
}
