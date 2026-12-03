import { ko } from '../../../../shared/i18n/ko'
import buttons from '../../../../shared/ui/buttons.module.css'
import type { BasicYaku, PickYakuQuestion } from '../../content/types'
import { useAnswer } from '../../model/useAnswer'
import { useToggleSet } from '../../model/useToggleSet'
import { BASIC_YAKU, basicYakuOf, sameYakuSet } from '../../model/winJudge'
import { Feedback } from '../parts/Feedback'
import { WinSceneView } from '../parts/WinSceneView'
import styles from '../Tutorial.module.css'
import { YakuResult } from './level2Results'

interface Props {
  question: PickYakuQuestion
  onAnswered(): void
}

export function PickYakuQuestionView({ question, onAnswered }: Props) {
  const t = ko.tutorial
  const { selected, toggle, clear } = useToggleSet<BasicYaku>(BASIC_YAKU.length)
  const { answer, submit, reset } = useAnswer<BasicYaku[]>(onAnswered)
  const retry = () => {
    reset()
    clear()
  }
  return (
    <>
      <p className={styles.prompt}>{t.prompts.pickYaku}</p>
      <WinSceneView scene={question.win} />
      <div className={styles.choices} role="group" aria-label={t.yakuGroup}>
        {BASIC_YAKU.map((yaku) => (
          <button
            key={yaku}
            type="button"
            aria-pressed={selected.has(yaku)}
            className={`${buttons.button} ${selected.has(yaku) ? buttons.primary : ''}`}
            disabled={answer !== null}
            onClick={() => toggle(yaku)}
          >
            {t.basicYaku[yaku]}
          </button>
        ))}
      </div>
      {answer === null && selected.size === 0 && <p className={styles.hint}>{t.pickAtLeastOneYaku}</p>}
      <button
        type="button"
        className={`${buttons.button} ${buttons.primary}`}
        disabled={answer !== null || selected.size === 0}
        onClick={() => submit([...selected])}
      >
        {t.check}
      </button>
      {answer !== null && (
        <Feedback correct={sameYakuSet(answer, basicYakuOf(question.win))} onRetry={retry}>
          <YakuResult scene={question.win} />
        </Feedback>
      )}
    </>
  )
}
