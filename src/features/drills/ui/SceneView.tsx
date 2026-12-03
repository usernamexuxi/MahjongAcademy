import { useMemo } from 'react'
import type { TileSize } from '../../../shared/ui/tile/TileFace'
import { ko } from '../../../shared/i18n/ko'
import { MeldRow } from '../../../shared/ui/meld/MeldRow'
import { TileFace } from '../../../shared/ui/tile/TileFace'
import type { WinScene } from '../content/types'
import { doraIndicatorKinds, isDealer, sceneTiles, WIND_KINDS } from '../model/winScene'
import styles from './Drills.module.css'

const text = ko.drills.scoring

function situationChips(scene: WinScene): { key: string; label: string }[] {
  const chips = [
    { key: 'dealer', label: isDealer(scene) ? text.dealer : text.child },
    { key: 'way', label: scene.tsumo ? text.tsumo : text.ron },
  ]
  if (scene.riichi !== undefined) chips.push({ key: 'riichi', label: scene.riichi === 'double' ? text.doubleRiichi : text.riichi })
  for (const special of scene.special ?? []) chips.push({ key: special, label: ko.drills.yaku.special[special] })
  chips.push({ key: 'round', label: text.roundWind(ko.tile(WIND_KINDS[scene.roundWind])) })
  chips.push({ key: 'seat', label: text.seatWind(ko.tile(WIND_KINDS[scene.seatWind])) })
  return chips
}

interface SceneViewProps {
  scene: WinScene
  size?: TileSize
}

/** 화료 장면: 닫힌 손(화료패는 따로) · 울음 · 상황(친/자, 쯔모/론, 리치, 바람, 도라 표시패). */
export function SceneView({ scene, size = 'md' }: SceneViewProps) {
  const { closed, winTile, melds } = useMemo(() => sceneTiles(scene), [scene])
  const hand = closed.filter((tile) => tile.id !== winTile.id).sort((a, b) => a.kind - b.kind || a.id - b.id)
  const dora = doraIndicatorKinds(scene)
  return (
    <>
      <div className={styles.scene}>
        <ul className={styles.tiles}>
          {hand.map((tile) => (
            <li key={tile.id}>
              <TileFace kind={tile.kind} red={tile.red} size={size} />
            </li>
          ))}
        </ul>
        <p className={styles.labeled}>
          <span>{text.winTile}</span>
          <TileFace kind={winTile.kind} red={winTile.red} size={size} highlight />
        </p>
        {melds.length > 0 && (
          <div className={styles.labeled}>
            <span>{text.melds}</span>
            {/* 공용 MeldRow 는 한 줄로만 놓여 좁은 화면에서 깡 넷이 잘린다. 울음마다 따로 그려 줄을 바꿀 수 있게 한다. */}
            <ul className={styles.meldWrap}>
              {melds.map((meld) => (
                <li key={meld.tiles.map((tile) => tile.id).join('-')}>
                  <MeldRow melds={[meld]} size={size} />
                </li>
              ))}
            </ul>
          </div>
        )}
      </div>
      <ul className={styles.chips}>
        {situationChips(scene).map((chip) => (
          <li key={chip.key}>{chip.label}</li>
        ))}
        {dora.map((kind) => (
          <li key={`dora-${kind}`}>
            {text.doraIndicator} <TileFace kind={kind} size="sm" />
          </li>
        ))}
      </ul>
    </>
  )
}
