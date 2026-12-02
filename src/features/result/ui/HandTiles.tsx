import type { Tile } from '../../../engine/tiles/tile'
import { ko } from '../../../shared/i18n/ko'
import { MeldRow } from '../../../shared/ui/meld/MeldRow'
import { TileFace } from '../../../shared/ui/tile/TileFace'
import type { RevealedHand } from '../model/revealedHand'
import styles from './HandTiles.module.css'

interface HandTilesProps {
  hand: RevealedHand
  /** 화료패. 손과 떼어 놓아 어느 패로 났는지 보이게 한다. 텐파이 공개면 없다. */
  winTile?: Tile
}

export function HandTiles({ hand, winTile }: HandTilesProps) {
  return (
    <div className={styles.row}>
      <ul className={styles.tiles}>
        {hand.closed.map((tile) => (
          <li key={tile.id}>
            <TileFace kind={tile.kind} red={tile.red} size="md" />
          </li>
        ))}
      </ul>
      {winTile !== undefined && (
        <figure className={styles.winTile}>
          <TileFace kind={winTile.kind} red={winTile.red} size="md" highlight />
          <figcaption>{ko.result.winTile}</figcaption>
        </figure>
      )}
      {hand.melds.length > 0 && <MeldRow melds={hand.melds} size="md" />}
    </div>
  )
}
