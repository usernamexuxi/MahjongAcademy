import { parseKinds } from '../../../../engine/tiles/notation'
import type { TileKind } from '../../../../engine/tiles/tile'
import { ko } from '../../../../shared/i18n/ko'
import { TileFace } from '../../../../shared/ui/tile/TileFace'
import type { DoraQuestion } from '../../content/types'
import { doraFor } from '../../model/doraJudge'
import { onlyKind } from '../../model/judge'
import { useAnswer } from '../../model/useAnswer'
import { Feedback } from '../parts/Feedback'
import { TileToggle } from '../parts/TileToggle'
import styles from '../Tutorial.module.css'

interface Props {
  question: DoraQuestion
  onAnswered(): void
}

export function DoraQuestionView({ question, onAnswered }: Props) {
  const t = ko.tutorial
  const { answer, submit, reset } = useAnswer<TileKind>(onAnswered)
  const indicator = onlyKind(question.indicator)
  const dora = doraFor(question.indicator)
  return (
    <>
      <p className={styles.prompt}>{t.doraPrompt}</p>
      <figure className={styles.incoming}>
        <TileFace kind={indicator} size="lg" />
        <figcaption>{t.indicator}</figcaption>
      </figure>
      <div className={styles.tiles} role="group" aria-label={t.lessons.dora.title}>
        {parseKinds(question.choices).map((kind) => (
          <TileToggle key={kind} kind={kind} selected={answer === kind} disabled={answer !== null} onToggle={() => submit(kind)} />
        ))}
      </div>
      {answer !== null && (
        <Feedback correct={answer === dora} onRetry={reset}>
          <p>{t.doraWhy(ko.tile(indicator), ko.tile(dora))}</p>
        </Feedback>
      )}
    </>
  )
}
