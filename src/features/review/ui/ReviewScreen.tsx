import { useId, useMemo, useState } from 'react'
import { ko } from '../../../shared/i18n/ko'
import buttons from '../../../shared/ui/buttons.module.css'
import { roundTitle } from '../model/reviewLines'
import { reviewRound } from '../model/roundReview'
import type { MatchRecord, RoundRecord } from '../model/reviewTypes'
import styles from './Review.module.css'
import { RoundReviewView } from './RoundReviewView'

interface ReviewProps {
  record: MatchRecord
  /** 처음 펼칠 국 번호. 없으면 첫 국. */
  initialRound?: number
  onClose(): void
}

type EndedRound = RoundRecord & { end: NonNullable<RoundRecord['end']> }

function RoundPicker({ rounds, selected, onSelect }: { rounds: readonly EndedRound[]; selected: number; onSelect(index: number): void }) {
  return (
    <nav aria-label={ko.review.roundsHeading}>
      <ul className={styles.rounds}>
        {rounds.map((round) => (
          <li key={round.index}>
            <button
              type="button"
              className={`${buttons.button} ${round.index === selected ? buttons.primary : ''}`}
              aria-pressed={round.index === selected}
              onClick={() => onSelect(round.index)}
            >
              {roundTitle(round.end)}
            </button>
          </li>
        ))}
      </ul>
    </nav>
  )
}

/** 복기 본문. 대국 뒤 화면과 국 결과 창 위의 겹친 창이 같이 쓴다. */
function ReviewBody({ record, initialRound, onClose, titleId }: ReviewProps & { titleId: string }) {
  const rounds = record.rounds.filter((round): round is EndedRound => round.end !== null)
  const [selected, setSelected] = useState(initialRound ?? rounds[0]?.index ?? 0)
  const chosen = rounds.find((round) => round.index === selected) ?? null
  const review = useMemo(() => (chosen === null ? null : reviewRound(chosen)), [chosen])
  return (
    <>
      <header className={styles.header}>
        <h1 id={titleId} className={styles.title}>
          {ko.review.title}
        </h1>
        <button type="button" className={buttons.button} onClick={onClose}>
          {ko.review.close}
        </button>
      </header>
      <p className={styles.intro}>{ko.review.intro}</p>
      {rounds.length === 0 ? (
        <p className={styles.intro}>{ko.review.empty}</p>
      ) : (
        <RoundPicker rounds={rounds} selected={selected} onSelect={setSelected} />
      )}
      {review !== null && <RoundReviewView key={review.index} review={review} />}
    </>
  )
}

/** 대국이 끝난 뒤의 복기 화면. */
export function ReviewScreen(props: ReviewProps) {
  const titleId = useId()
  return (
    <main className={styles.screen} aria-labelledby={titleId}>
      <ReviewBody {...props} titleId={titleId} />
    </main>
  )
}

/** 대국 중 국 결과 창에서 여는 복기. 판 위에 겹쳐 띄우고 닫으면 결과 창으로 돌아간다. */
export function ReviewOverlay(props: ReviewProps) {
  const titleId = useId()
  return (
    <div className={styles.overlay} role="dialog" aria-modal="true" aria-labelledby={titleId}>
      <div className={styles.screen}>
        <ReviewBody {...props} titleId={titleId} />
      </div>
    </div>
  )
}
