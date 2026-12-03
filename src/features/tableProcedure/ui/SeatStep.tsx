import { useState } from 'react'
import { createRng } from '../../../engine/tiles/rng'
import { ko } from '../../../shared/i18n/ko'
import buttons from '../../../shared/ui/buttons.module.css'
import { TileFace } from '../../../shared/ui/tile/TileFace'
import { SEAT_OFFSETS, type SeatOffset } from '../model/dice'
import { shuffledWinds } from '../model/tableSetup'
import { ChoiceQuestion } from './parts'
import { newSeed } from './seed'
import styles from './TableProcedure.module.css'

/** 동(東) 패의 종류 번호. 남·서·북은 그 뒤로 이어진다. */
const EAST_KIND = 27

const SEAT_CHOICES = SEAT_OFFSETS.map((offset) => ({ value: offset, label: ko.practice.relative(offset) }))

/** 엎어 둔 바람패 하나를 뽑고, 뽑은 바람으로 가동 기준 앉을 자리를 고른다. */
export function SeatStep() {
  const [seed, setSeed] = useState(newSeed)
  const [picked, setPicked] = useState<number | null>(null)
  const winds = shuffledWinds(createRng(seed))
  const drawn: SeatOffset | null = picked === null ? null : (winds[picked] ?? null)
  const restart = () => {
    setSeed(newSeed())
    setPicked(null)
  }
  return (
    <div className={styles.panel}>
      <p>{ko.practice.seat.howTo}</p>
      <ul className={styles.sticks}>
        {winds.map((wind, index) => (
          <li key={wind}>
            <button
              type="button"
              className={styles.tileButton}
              disabled={picked !== null}
              aria-label={ko.practice.seat.pick(index + 1)}
              onClick={() => setPicked(index)}
            >
              <TileFace kind={EAST_KIND + wind} facedown={picked !== index} highlight={picked === index} />
            </button>
          </li>
        ))}
      </ul>
      {drawn !== null && (
        <>
          <p>{ko.practice.seat.drew(ko.practice.windName(drawn))}</p>
          <ChoiceQuestion
            key={seed}
            question={ko.practice.seat.question}
            choices={SEAT_CHOICES}
            answer={drawn}
            explain={<p>{ko.practice.seat.explain}</p>}
          />
          <button type="button" className={buttons.button} onClick={restart}>
            {ko.practice.again}
          </button>
        </>
      )}
    </div>
  )
}
