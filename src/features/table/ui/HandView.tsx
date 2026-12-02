import type { Tile } from '../../../engine/tiles/tile'
import { ko } from '../../../shared/i18n/ko'
import { TileFace } from '../../../shared/ui/tile/TileFace'
import styles from './HandView.module.css'

interface HandViewProps {
  hand: readonly Tile[]
  /** 방금 쯔모한 패. 정렬하지 않고 오른쪽에 띄워 둔다. */
  drawn: Tile | null
  enabledIds: ReadonlySet<number>
  onDiscard(tileId: number): void
}

function byKind(a: Tile, b: Tile): number {
  return a.kind - b.kind || a.id - b.id
}

function tileLabel(tile: Tile): string {
  return tile.red ? `${ko.tile(tile.kind)} ${ko.table.red}` : ko.tile(tile.kind)
}

export function HandView({ hand, drawn, enabledIds, onDiscard }: HandViewProps) {
  const sorted = hand.filter((tile) => tile.id !== drawn?.id).sort(byKind)
  const ordered = drawn === null ? sorted : [...sorted, drawn]

  return (
    <ul className={styles.hand}>
      {ordered.map((tile) => (
        <li key={tile.id} className={tile.id === drawn?.id ? styles.drawn : undefined}>
          <button
            type="button"
            className={styles.tileButton}
            aria-label={tileLabel(tile)}
            title={tileLabel(tile)}
            disabled={!enabledIds.has(tile.id)}
            onClick={() => onDiscard(tile.id)}
          >
            <TileFace kind={tile.kind} red={tile.red} size="lg" />
          </button>
        </li>
      ))}
    </ul>
  )
}
