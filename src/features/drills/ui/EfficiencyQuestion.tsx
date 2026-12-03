import { useMemo, useState } from 'react'
import { parseTiles } from '../../../engine/tiles/notation'
import type { TileKind } from '../../../engine/tiles/tile'
import { ko } from '../../../shared/i18n/ko'
import { TileFace } from '../../../shared/ui/tile/TileFace'
import type { EfficiencyProblem } from '../content/types'
import { analyzeDiscards } from '../model/efficiency'
import styles from './Drills.module.css'
import { EfficiencyTable } from './EfficiencyTable'
import { Verdict } from './parts'

const text = ko.drills.efficiency

interface EfficiencyQuestionProps {
  problem: EfficiencyProblem
  onAnswered(correct: boolean): void
}

/** 문제 하나. 문제가 바뀌면 부르는 쪽이 key 로 새로 만들어 고른 패가 지워진다. */
export function EfficiencyQuestion({ problem, onAnswered }: EfficiencyQuestionProps) {
  const [picked, setPicked] = useState<TileKind | null>(null)
  const analysis = useMemo(() => analyzeDiscards(problem.hand), [problem.hand])
  const tiles = useMemo(() => parseTiles(problem.hand).sort((a, b) => a.kind - b.kind || a.id - b.id), [problem.hand])
  const answered = picked !== null
  const isBest = (kind: TileKind) => analysis.best.includes(kind)
  const pick = (kind: TileKind) => {
    setPicked(kind)
    onAnswered(isBest(kind))
  }
  return (
    <>
      <p className={styles.prompt}>{text.prompt}</p>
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
              <TileFace kind={tile.kind} red={tile.red} size="lg" highlight={answered && isBest(tile.kind)} />
            </button>
          </li>
        ))}
      </ul>
      {picked !== null && (
        <Verdict correct={isBest(picked)}>
          <p>{text.picked(ko.tile(picked))}</p>
          <p>{text.answer(analysis.best.map((kind) => ko.tile(kind)).join(', '))}</p>
          <p className={styles.note}>{text.rule}</p>
          <EfficiencyTable analysis={analysis} />
          <p className={styles.note}>{text.remainingNote}</p>
        </Verdict>
      )}
    </>
  )
}
