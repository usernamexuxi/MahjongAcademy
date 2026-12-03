import { ko } from '../../../../shared/i18n/ko'
import { withOccurrenceKeys } from '../../../../shared/lib/occurrenceKeys'
import { TileFace } from '../../../../shared/ui/tile/TileFace'
import type { WinCase } from '../../content/types'
import { onlyKind } from '../../model/judge'
import styles from '../Tutorial.module.css'
import { TileRow } from './TileRow'

/** 화료 장면: 닫힌 손 + 화료패 + 운 패, 그리고 멘젠·쯔모/론·리치 여부. */
export function WinSceneView({ scene }: { scene: WinCase }) {
  const t = ko.tutorial
  const melds = withOccurrenceKeys(scene.melds ?? [], (meld) => `${meld.type}${meld.tiles}`)
  return (
    <div className={styles.example}>
      <div className={styles.handWithTile}>
        <TileRow notation={scene.hand} label={t.hand} />
        <figure className={styles.incoming}>
          <TileFace kind={onlyKind(scene.winTile)} highlight />
          <figcaption>{t.winTile}</figcaption>
        </figure>
        {melds.length > 0 && (
          <div className={styles.melds} role="group" aria-label={t.melds}>
            {melds.map(({ key, item }) => (
              <TileRow key={key} notation={item.tiles} size="sm" />
            ))}
          </div>
        )}
      </div>
      <ul className={styles.situation}>
        <li>{melds.length === 0 ? t.menzen : t.opened}</li>
        <li>{scene.tsumo ? t.byTsumo : t.byRon}</li>
        <li>{scene.riichi ? t.riichiOn : t.riichiOff}</li>
      </ul>
    </div>
  )
}
