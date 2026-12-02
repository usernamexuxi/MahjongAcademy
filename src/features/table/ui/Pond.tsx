import type { PondEntry } from '../../../engine/game/types'
import { TileFace } from '../../../shared/ui/tile/TileFace'
import styles from './Pond.module.css'

interface PondProps {
  entries: readonly PondEntry[]
  /** 지금 선언을 기다리는 패. 어느 패에 응답하는지 보이게 강조한다. */
  highlightId: number | null
}

export function Pond({ entries, highlightId }: PondProps) {
  return (
    <ol className={styles.pond}>
      {entries.map((entry) => (
        <li key={entry.tile.id} className={entry.called ? styles.called : undefined}>
          <TileFace
            kind={entry.tile.kind}
            red={entry.tile.red}
            size="sm"
            rotated={entry.riichi}
            highlight={entry.tile.id === highlightId}
          />
        </li>
      ))}
    </ol>
  )
}
