import { useId, useState } from 'react'
import { ko } from '../../../shared/i18n/ko'
import buttons from '../../../shared/ui/buttons.module.css'
import { statsCards, type StatsCard } from '../model/statsRows'
import { useStats } from '../model/useStats'
import styles from './StatsScreen.module.css'

interface StatsScreenProps {
  onBack(): void
}

function CardView({ card }: { card: StatsCard }) {
  return (
    <section className={styles.card} aria-label={card.title}>
      <h2 className={styles.cardTitle}>{card.title}</h2>
      <dl className={styles.rows}>
        {card.rows.map((row) => (
          <div key={row.key} className={styles.row}>
            <dt>{row.label}</dt>
            <dd>{row.value}</dd>
          </div>
        ))}
      </dl>
    </section>
  )
}

/** 되돌릴 수 없는 일이라 한 번 더 묻는다. 창 띄우기(confirm) 대신 화면 안에서 묻는다 — 키보드로도 같은 흐름이다. */
function ResetControl({ onReset }: { onReset(): void }) {
  const [asking, setAsking] = useState(false)
  if (!asking) {
    return (
      <button type="button" className={buttons.button} onClick={() => setAsking(true)}>
        {ko.stats.reset}
      </button>
    )
  }
  return (
    <div className={styles.confirm} role="group" aria-label={ko.stats.reset}>
      <p>{ko.stats.resetQuestion}</p>
      <button type="button" className={buttons.button} onClick={() => setAsking(false)}>
        {ko.stats.resetNo}
      </button>
      <button
        type="button"
        className={`${buttons.button} ${buttons.primary}`}
        onClick={() => {
          onReset()
          setAsking(false)
        }}
      >
        {ko.stats.resetYes}
      </button>
    </div>
  )
}

export function StatsScreen({ onBack }: StatsScreenProps) {
  const titleId = useId()
  const { data, available, reset } = useStats()
  const cards = statsCards(data)
  return (
    <main className={styles.screen} aria-labelledby={titleId}>
      <header className={styles.header}>
        <h1 id={titleId} className={styles.title}>
          {ko.stats.title}
        </h1>
        <button type="button" className={buttons.button} onClick={onBack}>
          {ko.stats.back}
        </button>
      </header>
      <p className={styles.intro}>{available ? ko.stats.intro : ko.stats.unavailable}</p>
      {cards.length === 0 ? (
        <p className={styles.intro}>{ko.stats.empty}</p>
      ) : (
        <div className={styles.cards}>
          {cards.map((card) => (
            <CardView key={card.key} card={card} />
          ))}
        </div>
      )}
      {cards.length > 0 && <ResetControl onReset={reset} />}
    </main>
  )
}
