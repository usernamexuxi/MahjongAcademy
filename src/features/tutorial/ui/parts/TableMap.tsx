import { FIRST_HONOR } from '../../../../engine/hand/counts'
import { ko } from '../../../../shared/i18n/ko'
import { BUTTON_LABELS } from '../../content/screenLesson'
import styles from './TableMap.module.css'
import { TileRow } from './TileRow'

const [, right, across, left] = ko.table.seatNames
const EAST = FIRST_HONOR
const CENTER_ITEMS = [
  ko.table.round(EAST, 1),
  ko.table.honba,
  ko.table.riichiSticks,
  ko.table.wallRemaining,
  ko.table.doraIndicators,
  ko.tutorial.lessons.screen.centerPanel.score,
]
const b = BUTTON_LABELS
const ACTION_ITEMS = [b.chi, b.pon, b.kan, b.ron, b.tsumo, b.riichi, b.pass]

/** 실제 대국 화면(features/table)의 자리 배치를 줄인 그림. 문구는 대국 화면과 같은 ko.table·ko.action 을 쓴다. */
export function TableMap() {
  const text = ko.tutorial.lessons.screen
  return (
    <figure className={styles.map} aria-label={text.mapLabel}>
      <Region area={styles.top} title={across} note={text.pondOf(across)} />
      <Region area={styles.left} title={left} note={text.pondOf(left)} />
      <Region area={styles.right} title={right} note={text.pondOf(right)} />
      <div className={`${styles.region} ${styles.center}`}>
        <strong>{text.centerPanel.title}</strong>
        <ul className={styles.items}>
          {CENTER_ITEMS.map((item) => (
            <li key={item}>{item}</li>
          ))}
        </ul>
      </div>
      <div className={`${styles.region} ${styles.pond}`}>
        <strong>{text.myPond}</strong>
        <TileRow notation="9m1p7z" size="sm" />
      </div>
      <div className={`${styles.region} ${styles.hand}`}>
        <strong>{text.myHand}</strong>
        <TileRow notation="234m567p345s6688s" size="sm" />
      </div>
      <div className={`${styles.region} ${styles.actions}`}>
        <strong>{text.actionBar}</strong>
        <ul className={styles.items}>
          {ACTION_ITEMS.map((label) => (
            <li key={label} className={styles.mockButton}>
              {label}
            </li>
          ))}
        </ul>
      </div>
    </figure>
  )
}

function Region({ area, title, note }: { area: string | undefined; title: string; note: string }) {
  return (
    <div className={`${styles.region} ${area ?? ''}`}>
      <strong>{title}</strong>
      <span>{note}</span>
    </div>
  )
}
