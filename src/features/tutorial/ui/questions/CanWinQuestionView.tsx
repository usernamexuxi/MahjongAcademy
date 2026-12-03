import { ko } from '../../../../shared/i18n/ko'
import type { CanWinQuestion } from '../../content/types'
import { useAnswer } from '../../model/useAnswer'
import { evaluateCase } from '../../model/winJudge'
import { Feedback } from '../parts/Feedback'
import { WinSceneView } from '../parts/WinSceneView'
import { YesNoChoices } from '../parts/YesNoChoices'
import styles from '../Tutorial.module.css'
import { YakuResult } from './level2Results'

interface Props {
  question: CanWinQuestion
  onAnswered(): void
}

export function CanWinQuestionView({ question, onAnswered }: Props) {
  const t = ko.tutorial
  const { answer, submit, reset } = useAnswer<boolean>(onAnswered)
  return (
    <>
      <p className={styles.prompt}>{t.prompts.canWin}</p>
      <WinSceneView scene={question.win} />
      <YesNoChoices yes={t.can} no={t.cannot} disabled={answer !== null} onPick={submit} />
      {answer !== null && (
        <Feedback correct={answer === (evaluateCase(question.win) !== null)} onRetry={reset}>
          <YakuResult scene={question.win} />
        </Feedback>
      )}
    </>
  )
}
