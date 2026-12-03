import { ko } from '../../../../shared/i18n/ko'
import { TileFace } from '../../../../shared/ui/tile/TileFace'
import type { FuritenQuestion } from '../../content/types'
import { canRon } from '../../model/furitenJudge'
import { onlyKind } from '../../model/judge'
import { useAnswer } from '../../model/useAnswer'
import { Feedback } from '../parts/Feedback'
import { TileRow } from '../parts/TileRow'
import { YesNoChoices } from '../parts/YesNoChoices'
import styles from '../Tutorial.module.css'
import { FuritenResult } from './level2Results'

interface Props {
  question: FuritenQuestion
  onAnswered(): void
}

export function FuritenQuestionView({ question, onAnswered }: Props) {
  const t = ko.tutorial
  const { answer, submit, reset } = useAnswer<boolean>(onAnswered)
  return (
    <>
      <p className={styles.prompt}>{t.prompts.furiten}</p>
      <div className={styles.handWithTile}>
        <TileRow notation={question.hand} label={t.hand} />
        <figure className={styles.incoming}>
          <TileFace kind={onlyKind(question.winTile)} highlight />
          <figcaption>{t.discardedTile}</figcaption>
        </figure>
      </div>
      <p>{t.discards}</p>
      <TileRow notation={question.discards} size="sm" label={t.discards} />
      <YesNoChoices yes={t.can} no={t.cannot} disabled={answer !== null} onPick={submit} />
      {answer !== null && (
        <Feedback correct={answer === canRon(question)} onRetry={reset}>
          <FuritenResult question={question} />
        </Feedback>
      )}
    </>
  )
}
