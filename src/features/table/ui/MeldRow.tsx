import type { Meld } from '../../../engine/game/types'
import type { Tile } from '../../../engine/tiles/tile'
import { TileFace, type TileSize } from '../../../shared/ui/tile/TileFace'
import styles from './MeldRow.module.css'

interface MeldRowProps {
  melds: readonly Meld[]
  size: TileSize
  /** 좌우 자리처럼 세로로 쌓는다. 패도 눕혀 그린다. */
  vertical?: boolean
}

const ANKAN_SHOWN_FROM = 1
const ANKAN_SHOWN_TO = 2

/** 안깡은 실제 탁자처럼 양 끝을 엎어 둔다(남이 준 패가 없다는 표시). */
function isHidden(meld: Meld, index: number): boolean {
  return meld.type === 'ankan' && (index < ANKAN_SHOWN_FROM || index > ANKAN_SHOWN_TO)
}

function meldTiles(meld: Meld): { tile: Tile; hidden: boolean }[] {
  return meld.tiles.map((tile, index) => ({ tile, hidden: isHidden(meld, index) }))
}

export function MeldRow({ melds, size, vertical = false }: MeldRowProps) {
  return (
    <ul className={vertical ? `${styles.melds} ${styles.vertical}` : styles.melds}>
      {melds.map((meld) => (
        <li key={meld.tiles.map((tile) => tile.id).join('-')} className={styles.meld}>
          {meldTiles(meld).map(({ tile, hidden }) => (
            <TileFace key={tile.id} kind={tile.kind} red={tile.red} size={size} facedown={hidden} rotated={vertical} />
          ))}
        </li>
      ))}
    </ul>
  )
}
