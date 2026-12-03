import { ko } from '../../../../shared/i18n/ko'
import buttons from '../../../../shared/ui/buttons.module.css'
import { TileFace } from '../../../../shared/ui/tile/TileFace'
import type { WinType, WinTypeQuestion } from '../../content/types'
import { onlyKind, winTypeOf } from '../../model/judge'
import { useAnswer } from '../../model/useAnswer'
import { Feedback } from '../parts/Feedback'
import { TileRow } from '../parts/TileRow'
import styles from '../Tutorial.module.css'
import { WinTypeResult } from './results'

interface Props {
  question: WinTypeQuestion
  onAnswered(): void
}

const WIN_TYPES: readonly WinType[] = ['tsumo', 'ron']

export function WinTypeQuestionView({ question, onAnswered }: Props) {
  const { answer, submit, reset } = useAnswer<WinType>(onAnswered)
  return (
    <>
      <p className={styles.prompt}>{ko.tutorial.prompts.winType}</p>
      <div className={styles.handWithTile}>
        <TileRow notation={question.hand} label={ko.tutorial.hand} />
        <figure className={styles.incoming}>
          <TileFace kind={onlyKind(question.winTile)} highlight />
          <figcaption>{ko.tutorial.incomingTile}</figcaption>
        </figure>
      </div>
      <p>{ko.tutorial.situation[question.source]}</p>
      <div className={styles.choices}>
        {WIN_TYPES.map((type) => (
          <button key={type} type="button" className={buttons.button} disabled={answer !== null} onClick={() => submit(type)}>
            {ko.action[type]}
          </button>
        ))}
      </div>
      {answer !== null && (
        <Feedback correct={answer === winTypeOf(question.source)} onRetry={reset}>
          <WinTypeResult question={question} />
        </Feedback>
      )}
    </>
  )
}
