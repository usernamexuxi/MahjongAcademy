import { ko } from '../../../shared/i18n/ko'
import { TileFace } from '../../../shared/ui/tile/TileFace'
import { RIICHI_SEAT, type DangerAnalysis } from '../model/dangerDrill'
import styles from './Drills.module.css'

const text = ko.drills.danger
/** 근거 문장의 주어. 문제의 자리는 내가 0 이라 리치한 자리 그대로 상대 위치다. */
const who = ko.teach.subjects[RIICHI_SEAT]

/** 후보마다 위험 단계와 근거. 판정은 위험도 모델 결과를 그대로 보여 준다(설계 §8). */
export function DangerTable({ analysis }: { analysis: DangerAnalysis }) {
  const safest = new Set(analysis.safest)
  return (
    <table className={styles.table}>
      <thead>
        <tr>
          <th scope="col" className={styles.fitColumn}>
            {text.columns.discard}
          </th>
          <th scope="col" className={styles.fitColumn}>
            {text.columns.tier}
          </th>
          <th scope="col">{text.columns.reason}</th>
        </tr>
      </thead>
      <tbody>
        {analysis.options.map((option) => (
          <tr key={option.kind} className={safest.has(option.kind) ? styles.bestRow : undefined}>
            <td className={styles.fitColumn}>
              <TileFace kind={option.kind} size="sm" />
              {safest.has(option.kind) && <span className={styles.bestMark}> {text.bestMark}</span>}
            </td>
            <td className={styles.fitColumn}>{ko.defense.tiers[option.tier]}</td>
            <td>{option.reasons.map((reason) => ko.defense.reasons[reason](who)).join(' · ')}</td>
          </tr>
        ))}
      </tbody>
    </table>
  )
}
