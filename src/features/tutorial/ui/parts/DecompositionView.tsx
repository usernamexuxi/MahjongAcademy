import type { Decomposition } from '../../../../engine/hand/decompose'
import { ko } from '../../../../shared/i18n/ko'
import { withOccurrenceKeys } from '../../../../shared/lib/occurrenceKeys'
import { blockKinds } from '../../model/judge'
import styles from '../Tutorial.module.css'
import { KindRow } from './TileRow'

export function DecompositionView({ decomposition }: { decomposition: Decomposition }) {
  const blocks = withOccurrenceKeys(decomposition.blocks, (block) => `${block.type}${block.first}`)
  return (
    <ul className={styles.groups} aria-label={ko.tutorial.decomposition}>
      {blocks.map(({ key, item }) => (
        <li key={key} className={styles.group}>
          <KindRow kinds={blockKinds(item)} size="sm" />
          <span className={styles.groupLabel}>{ko.tutorial.block[item.type]}</span>
        </li>
      ))}
      <li className={styles.group}>
        <KindRow kinds={[decomposition.pair, decomposition.pair]} size="sm" />
        <span className={styles.groupLabel}>{ko.tutorial.block.pair}</span>
      </li>
    </ul>
  )
}
