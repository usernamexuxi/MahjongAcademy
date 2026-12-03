import type { Meld } from '../../../engine/game/types'
import { ko } from '../../../shared/i18n/ko'
import { MeldRow } from '../../../shared/ui/meld/MeldRow'
import { TileFace } from '../../../shared/ui/tile/TileFace'
import type { HandGroup } from '../model/winGroups'
import styles from './HandTiles.module.css'

interface HandGroupsProps {
  groups: readonly HandGroup[]
  melds: readonly Meld[]
  winTileId: number
}

const ROLE_LABEL: Record<HandGroup['role'], string | null> = {
  set: ko.teach.result.set,
  pair: ko.teach.result.pair,
  whole: null,
}

/** 화료한 손을 몸통·머리 묶음으로 띄어 보여 주고, 화료패를 강조한다. 울음은 따로 「울음」으로 붙인다. */
export function HandGroups({ groups, melds, winTileId }: HandGroupsProps) {
  return (
    <div className={styles.row} aria-label={ko.teach.result.hand}>
      {groups.map((group) => (
        <figure key={group.key} className={styles.group}>
          <div className={styles.tiles}>
            {group.tiles.map((tile) => (
              <TileFace key={tile.id} kind={tile.kind} red={tile.red} size="md" highlight={tile.id === winTileId} />
            ))}
          </div>
          {ROLE_LABEL[group.role] !== null && <figcaption>{ROLE_LABEL[group.role]}</figcaption>}
        </figure>
      ))}
      {melds.length > 0 && (
        <figure className={styles.group}>
          <MeldRow melds={melds} size="md" />
          <figcaption>{ko.teach.result.meld}</figcaption>
        </figure>
      )}
    </div>
  )
}
