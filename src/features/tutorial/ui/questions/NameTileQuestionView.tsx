import { parseKinds } from '../../../../engine/tiles/notation'
import type { TileKind } from '../../../../engine/tiles/tile'
import { ko } from '../../../../shared/i18n/ko'
import buttons from '../../../../shared/ui/buttons.module.css'
import { TileFace } from '../../../../shared/ui/tile/TileFace'
import type { NameTileQuestion } from '../../content/types'
import { onlyKind } from '../../model/judge'
import { useAnswer } from '../../model/useAnswer'
import { Feedback } from '../parts/Feedback'
import styles from '../Tutorial.module.css'
import { NameTileResult } from './results'

interface Props {
  question: NameTileQuestion
  onAnswered(): void
}

export function NameTileQuestionView({ question, onAnswered }: Props) {
  const { answer, submit, reset } = useAnswer<TileKind>(onAnswered)
  const target = onlyKind(question.tile)
  return (
    <>
      <p className={styles.prompt}>{ko.tutorial.prompts.nameTile}</p>
      <TileFace kind={target} size="lg" />
      <div className={styles.choices}>
        {parseKinds(question.choices).map((kind) => (
          <button key={kind} type="button" className={buttons.button} disabled={answer !== null} onClick={() => submit(kind)}>
            {ko.tile(kind)}
          </button>
        ))}
      </div>
      {answer !== null && (
        <Feedback correct={answer === target} onRetry={reset}>
          <NameTileResult question={question} />
        </Feedback>
      )}
    </>
  )
}
