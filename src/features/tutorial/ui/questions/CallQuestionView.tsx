import { ko } from '../../../../shared/i18n/ko'
import { TileFace } from '../../../../shared/ui/tile/TileFace'
import type { CallQuestion } from '../../content/types'
import { callVerdict } from '../../model/callJudge'
import { onlyKind } from '../../model/judge'
import { useAnswer } from '../../model/useAnswer'
import { Feedback } from '../parts/Feedback'
import { SeatMap } from '../parts/SeatMap'
import { TileRow } from '../parts/TileRow'
import { YesNoChoices } from '../parts/YesNoChoices'
import styles from '../Tutorial.module.css'
import { CallResult } from './level2Results'

interface Props {
  question: CallQuestion
  onAnswered(): void
}

export function CallQuestionView({ question, onAnswered }: Props) {
  const t = ko.tutorial
  const { answer, submit, reset } = useAnswer<boolean>(onAnswered)
  return (
    <>
      <p className={styles.prompt}>{t.prompts.call(t.callName[question.call])}</p>
      <div className={styles.handWithTile}>
        <TileRow notation={question.hand} label={t.hand} />
        <figure className={styles.incoming}>
          <TileFace kind={onlyKind(question.tile)} highlight />
          <figcaption>{t.callFrom[question.from]}</figcaption>
        </figure>
      </div>
      <SeatMap from={question.from} />
      <YesNoChoices yes={t.can} no={t.cannot} disabled={answer !== null} onPick={submit} />
      {answer !== null && (
        <Feedback correct={answer === (callVerdict(question) === 'ok')} onRetry={reset}>
          <CallResult question={question} />
        </Feedback>
      )}
    </>
  )
}
