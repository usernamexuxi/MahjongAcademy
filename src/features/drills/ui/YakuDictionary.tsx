import { ko } from '../../../shared/i18n/ko'
import { YAKU_EXAMPLES } from '../content/yakuExamples'
import { yakuGroups, type YakuEntry } from '../model/yakuDictionary'
import styles from './Drills.module.css'
import { SceneView } from './SceneView'

const GROUPS = yakuGroups()

function YakuCard({ entry }: { entry: YakuEntry }) {
  return (
    <li className={styles.card}>
      <h3 className={styles.cardTitle}>
        <span>{ko.yaku[entry.id]}</span>
        <span className={styles.cardHan}>{entry.hanLabel}</span>
      </h3>
      <p>{ko.drills.yakuConditions[entry.id]}</p>
      <span className={styles.meta}>{ko.drills.yaku.example}</span>
      <SceneView scene={YAKU_EXAMPLES[entry.id]} size="sm" />
    </li>
  )
}

/** 엔진이 아는 역 전부. 예시 손은 시험이 엔진에 넣어 그 역이 붙는지 확인한 것이다. */
export function YakuDictionary() {
  return (
    <>
      {GROUPS.map((group) => (
        <section key={group.key} className={styles.group} aria-label={group.title}>
          <h2 className={styles.groupTitle}>{group.title}</h2>
          <ul className={styles.cards}>
            {group.entries.map((entry) => (
              <YakuCard key={entry.id} entry={entry} />
            ))}
          </ul>
        </section>
      ))}
    </>
  )
}
