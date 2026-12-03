import { ko } from '../../../shared/i18n/ko'
import { TileFace } from '../../../shared/ui/tile/TileFace'
import type { EfficiencyAnalysis } from '../model/efficiency'
import styles from './Drills.module.css'
import { KindRow } from './parts'

const text = ko.drills.efficiency

/** 후보마다 버린 뒤 샹텐·유효패·장수. 문장 속 수치를 손으로 쓰지 않고 엔진 결과를 그대로 보여 준다(설계 §8). */
export function EfficiencyTable({ analysis }: { analysis: EfficiencyAnalysis }) {
  const best = new Set(analysis.best)
  return (
    <table className={styles.table}>
      <thead>
        <tr>
          <th scope="col">{text.columns.discard}</th>
          <th scope="col">{text.columns.shanten}</th>
          <th scope="col">{text.columns.ukeire}</th>
          <th scope="col">{text.columns.count}</th>
        </tr>
      </thead>
      <tbody>
        {analysis.options.map((option) => (
          <tr key={option.kind} className={best.has(option.kind) ? styles.bestRow : undefined}>
            <td>
              <TileFace kind={option.kind} size="sm" />
              {best.has(option.kind) && <span className={styles.bestMark}> {text.bestMark}</span>}
            </td>
            <td>{text.shanten(option.shanten)}</td>
            <td>
              <KindRow kinds={option.ukeire.map((entry) => entry.kind)} />
            </td>
            <td>{text.count(option.ukeire.length, option.count)}</td>
          </tr>
        ))}
      </tbody>
    </table>
  )
}
