import { useMemo, useState } from 'react'
import { ko } from '../../../shared/i18n/ko'
import buttons from '../../../shared/ui/buttons.module.css'
import type { ScoringProblem } from '../content/types'
import { payoutOf } from '../model/payout'
import { pointChoices } from '../model/pointChoices'
import { breakdownOf } from '../model/scoreBreakdown'
import { isDealer, sceneScore } from '../model/winScene'
import styles from './Drills.module.css'
import { Verdict } from './parts'
import { SceneView } from './SceneView'
import { ScoreBreakdownView } from './ScoreBreakdownView'

const text = ko.drills.scoring

interface ScoringQuestionProps {
  problem: ScoringProblem
  onAnswered(correct: boolean): void
}

function useScoring(problem: ScoringProblem) {
  return useMemo(() => {
    const score = sceneScore(problem.scene)
    // 문제는 엔진이 역을 확인한 장면만 들어온다(고정 문제는 시험, 새 문제는 생성기가 거른다).
    if (score === null) throw new Error(`역이 없는 장면이 문제로 나왔습니다: ${problem.id}`)
    const way = { dealer: isDealer(problem.scene), tsumo: problem.scene.tsumo }
    const payout = payoutOf(score.base, way)
    return { correct: payout.total, choices: pointChoices(score, way), breakdown: breakdownOf(score, payout) }
  }, [problem])
}

/** 문제 하나. 문제가 바뀌면 부르는 쪽이 key 로 새로 만들어 고른 답이 지워진다. */
export function ScoringQuestion({ problem, onAnswered }: ScoringQuestionProps) {
  const [picked, setPicked] = useState<number | null>(null)
  const { correct, choices, breakdown } = useScoring(problem)
  const pick = (points: number) => {
    setPicked(points)
    onAnswered(points === correct)
  }
  return (
    <>
      <p className={styles.prompt}>{text.prompt}</p>
      <SceneView scene={problem.scene} />
      <div className={styles.choices}>
        {choices.map((points) => (
          <button
            key={points}
            type="button"
            aria-pressed={picked === points}
            disabled={picked !== null}
            className={`${buttons.button} ${picked === points ? styles.choicePicked : ''}`}
            onClick={() => pick(points)}
          >
            {text.points(points)}
          </button>
        ))}
      </div>
      {picked !== null && (
        <Verdict correct={picked === correct}>
          <p>{text.picked(picked)}</p>
          <p>{text.answer(correct)}</p>
          <ScoreBreakdownView breakdown={breakdown} />
        </Verdict>
      )}
    </>
  )
}
