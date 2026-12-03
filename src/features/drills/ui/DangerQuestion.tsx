import { useMemo, useState } from 'react'
import type { TileKind } from '../../../engine/tiles/tile'
import { ko } from '../../../shared/i18n/ko'
import { TileFace } from '../../../shared/ui/tile/TileFace'
import type { DangerProblem } from '../content/types'
import { analyzeDanger, dangerScene } from '../model/dangerDrill'
import { DangerSceneView } from './DangerSceneView'
import { DangerTable } from './DangerTable'
import styles from './Drills.module.css'
import { Verdict } from './parts'

const text = ko.drills.danger

interface DangerQuestionProps {
  problem: DangerProblem
  onAnswered(correct: boolean): void
}

/** 문제 하나. 문제가 바뀌면 부르는 쪽이 key 로 새로 만들어 고른 패가 지워진다. */
export function DangerQuestion({ problem, onAnswered }: DangerQuestionProps) {
  const [picked, setPicked] = useState<TileKind | null>(null)
  const scene = useMemo(() => dangerScene(problem), [problem])
  const analysis = useMemo(() => analyzeDanger(scene), [scene])
  const tiles = useMemo(() => [...scene.hand].sort((a, b) => a.kind - b.kind || a.id - b.id), [scene])
  const answered = picked !== null
  const isSafest = (kind: TileKind) => analysis.safest.includes(kind)
  const pick = (kind: TileKind) => {
    setPicked(kind)
    onAnswered(isSafest(kind))
  }
  return (
    <>
      <p className={styles.prompt}>{text.prompt}</p>
      <DangerSceneView scene={scene} />
      <ul className={styles.tiles} aria-label={text.prompt}>
        {tiles.map((tile) => (
          <li key={tile.id}>
            <button
              type="button"
              aria-pressed={picked === tile.kind}
              disabled={answered}
              className={`${styles.tileButton} ${picked === tile.kind ? styles.tilePicked : ''}`}
              onClick={() => pick(tile.kind)}
            >
              <TileFace kind={tile.kind} red={tile.red} size="lg" highlight={answered && isSafest(tile.kind)} />
            </button>
          </li>
        ))}
      </ul>
      {picked !== null && (
        <Verdict correct={isSafest(picked)}>
          <p>{text.picked(ko.tile(picked))}</p>
          <p>{text.answer(analysis.safest.map((kind) => ko.tile(kind)).join(', '))}</p>
          <p className={styles.note}>{text.rule}</p>
          <DangerTable analysis={analysis} />
        </Verdict>
      )}
    </>
  )
}
