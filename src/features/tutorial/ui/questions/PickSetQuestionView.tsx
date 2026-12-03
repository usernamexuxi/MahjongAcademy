import { useMemo } from 'react'
import { parseTiles } from '../../../../engine/tiles/notation'
import type { TileKind } from '../../../../engine/tiles/tile'
import { ko } from '../../../../shared/i18n/ko'
import buttons from '../../../../shared/ui/buttons.module.css'
import type { PickSetQuestion } from '../../content/types'
import { setClaimOf } from '../../model/judge'
import { useAnswer } from '../../model/useAnswer'
import { useToggleSet } from '../../model/useToggleSet'
import { Feedback } from '../parts/Feedback'
import { TileToggle } from '../parts/TileToggle'
import styles from '../Tutorial.module.css'
import { PickSetResult } from './results'

const SET_SIZE = 3

interface Props {
  question: PickSetQuestion
  onAnswered(): void
}

export function PickSetQuestionView({ question, onAnswered }: Props) {
  const tiles = useMemo(() => parseTiles(question.hand), [question.hand])
  const { selected, toggle, clear } = useToggleSet<number>(SET_SIZE)
  const { answer, submit, reset } = useAnswer<TileKind[]>(onAnswered)
  const pickedKinds = tiles.filter((tile) => selected.has(tile.id)).map((tile) => tile.kind)
  const retry = () => {
    reset()
    clear()
  }
  return (
    <>
      <p className={styles.prompt}>{ko.tutorial.prompts.pickSet}</p>
      <div className={styles.tiles} role="group" aria-label={ko.tutorial.hand}>
        {tiles.map((tile) => (
          <TileToggle
            key={tile.id}
            kind={tile.kind}
            red={tile.red}
            selected={selected.has(tile.id)}
            disabled={answer !== null}
            onToggle={() => toggle(tile.id)}
          />
        ))}
      </div>
      {answer === null && selected.size < SET_SIZE && <p className={styles.hint}>{ko.tutorial.pickThree}</p>}
      <button
        type="button"
        className={`${buttons.button} ${buttons.primary}`}
        disabled={answer !== null || selected.size !== SET_SIZE}
        onClick={() => submit(pickedKinds)}
      >
        {ko.tutorial.check}
      </button>
      {answer !== null && (
        <Feedback correct={setClaimOf(answer) !== 'none'} onRetry={retry}>
          <PickSetResult question={question} picked={answer} />
        </Feedback>
      )}
    </>
  )
}
