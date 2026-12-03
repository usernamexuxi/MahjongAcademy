import { ko } from '../../../shared/i18n/ko'
import { TileFace } from '../../../shared/ui/tile/TileFace'
import type { DangerScene } from '../model/dangerDrill'
import styles from './Drills.module.css'

const text = ko.drills.danger

/** 리치한 사람의 버림패(선언패는 눕힌다) · 리치 뒤 넘긴 패 · 도라 표시패. */
export function DangerSceneView({ scene }: { scene: DangerScene }) {
  return (
    <div className={styles.scene}>
      <div className={styles.labeled}>
        <span>{text.riichiPond}</span>
        <ul className={styles.tiles}>
          {scene.riichiPond.map((entry) => (
            <li key={entry.tile.id}>
              <TileFace kind={entry.tile.kind} size="sm" rotated={entry.riichi} />
            </li>
          ))}
        </ul>
      </div>
      {scene.passed.length > 0 && (
        <div className={styles.labeled}>
          <span>{text.passed}</span>
          <ul className={styles.tiles}>
            {scene.passed.map((entry) => (
              <li key={entry.tile.id}>
                <TileFace kind={entry.tile.kind} size="sm" />
              </li>
            ))}
          </ul>
        </div>
      )}
      <p className={styles.labeled}>
        <span>{text.doraIndicator}</span>
        <TileFace kind={scene.doraIndicator.kind} size="sm" />
      </p>
    </div>
  )
}
