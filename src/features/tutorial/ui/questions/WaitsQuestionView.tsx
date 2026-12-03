import { parseKinds } from '../../../../engine/tiles/notation'
import type { TileKind } from '../../../../engine/tiles/tile'
import { ko } from '../../../../shared/i18n/ko'
import buttons from '../../../../shared/ui/buttons.module.css'
import type { WaitsQuestion } from '../../content/types'
import { sameKindSet, waitsOf } from '../../model/judge'
import { useAnswer } from '../../model/useAnswer'
import { useToggleSet } from '../../model/useToggleSet'
import { Feedback } from '../parts/Feedback'
import { TileRow } from '../parts/TileRow'
import { TileToggle } from '../parts/TileToggle'
import styles from '../Tutorial.module.css'
import { WaitsResult } from './results'

interface Props {
  question: WaitsQuestion
  onAnswered(): void
}

export function WaitsQuestionView({ question, onAnswered }: Props) {
  const choices = parseKinds(question.choices)
  const { selected, toggle, clear } = useToggleSet<TileKind>(choices.length)
  const { answer, submit, reset } = useAnswer<TileKind[]>(onAnswered)
  const retry = () => {
    reset()
    clear()
  }
  return (
    <>
      <p className={styles.prompt}>{ko.tutorial.prompts.waits}</p>
      <TileRow notation={question.hand} label={ko.tutorial.hand} />
      <div className={styles.tiles} role="group" aria-label={ko.tutorial.waitsAre}>
        {choices.map((kind) => (
          <TileToggle
            key={kind}
            kind={kind}
            selected={selected.has(kind)}
            disabled={answer !== null}
            onToggle={() => toggle(kind)}
          />
        ))}
      </div>
      {answer === null && selected.size === 0 && <p className={styles.hint}>{ko.tutorial.pickAtLeastOne}</p>}
      <button
        type="button"
        className={`${buttons.button} ${buttons.primary}`}
        disabled={answer !== null || selected.size === 0}
        onClick={() => submit([...selected])}
      >
        {ko.tutorial.check}
      </button>
      {answer !== null && (
        <Feedback correct={sameKindSet(answer, waitsOf(question.hand))} onRetry={retry}>
          <WaitsResult question={question} />
        </Feedback>
      )}
    </>
  )
}
