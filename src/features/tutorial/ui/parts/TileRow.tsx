import { parseTiles } from '../../../../engine/tiles/notation'
import type { TileKind } from '../../../../engine/tiles/tile'
import { withOccurrenceKeys } from '../../../../shared/lib/occurrenceKeys'
import { TileFace, type TileSize } from '../../../../shared/ui/tile/TileFace'
import type { Notation } from '../../content/types'
import styles from '../Tutorial.module.css'

interface TileRowProps {
  notation: Notation
  size?: TileSize
  label?: string
}

export function TileRow({ notation, size = 'md', label }: TileRowProps) {
  return (
    <ul className={styles.tiles} aria-label={label}>
      {parseTiles(notation).map((tile) => (
        <li key={tile.id}>
          <TileFace kind={tile.kind} red={tile.red} size={size} />
        </li>
      ))}
    </ul>
  )
}

interface KindRowProps {
  kinds: readonly TileKind[]
  size?: TileSize
}

/** 엔진이 돌려준 kind 목록(나눈 모양·대기패)을 그린다. 같은 kind 가 여러 번 나올 수 있다. */
export function KindRow({ kinds, size = 'md' }: KindRowProps) {
  return (
    <ul className={styles.tiles}>
      {withOccurrenceKeys(kinds, (kind) => kind).map(({ key, item }) => (
        <li key={key}>
          <TileFace kind={item} size={size} />
        </li>
      ))}
    </ul>
  )
}
