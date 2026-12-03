import { useState } from 'react'
import { createRng } from '../../../engine/tiles/rng'
import { ko } from '../../../shared/i18n/ko'
import buttons from '../../../shared/ui/buttons.module.css'
import { SEAT_OFFSETS } from '../model/dice'
import { rollDealerDecision } from '../model/tableSetup'
import { ChoiceQuestion, DiceView } from './parts'
import { newSeed } from './seed'
import styles from './TableProcedure.module.css'

const SEAT_CHOICES = SEAT_OFFSETS.map((offset) => ({ value: offset, label: ko.practice.relative(offset) }))

/** 굴린 횟수. 첫 번째 문제를 풀어야 두 번째로 굴릴 수 있다. */
type Rolls = 0 | 1 | 2

/** 가동이 한 번, 두 번째로 굴릴 사람이 한 번 주사위를 굴려 첫 친을 정한다. */
export function DealerStep() {
  const [seed, setSeed] = useState(newSeed)
  const [rolls, setRolls] = useState<Rolls>(0)
  const [firstAnswered, setFirstAnswered] = useState(false)
  const decision = rollDealerDecision(createRng(seed))
  const restart = () => {
    setSeed(newSeed())
    setRolls(0)
    setFirstAnswered(false)
  }
  const roll = () => setRolls(rolls === 0 ? 1 : 2)
  const rollButton = (
    <button type="button" className={`${buttons.button} ${buttons.primary}`} onClick={roll}>
      {ko.practice.dice.roll}
    </button>
  )
  return (
    <div className={styles.panel}>
      <p>{ko.practice.dealer.firstHowTo}</p>
      <p className={styles.note}>{ko.practice.dice.rule}</p>
      {rolls === 0 && rollButton}
      {rolls >= 1 && (
        <>
          <DiceView dice={decision.first} />
          <ChoiceQuestion
            key={`${seed}-first`}
            question={ko.practice.dealer.firstQuestion}
            choices={SEAT_CHOICES}
            answer={decision.secondRoller}
            explain={<p>{ko.practice.dealer.secondHowTo(ko.practice.relative(decision.secondRoller))}</p>}
            onAnswered={() => setFirstAnswered(true)}
          />
        </>
      )}
      {firstAnswered && rolls === 1 && rollButton}
      {rolls === 2 && (
        <>
          <DiceView dice={decision.second} />
          <ChoiceQuestion
            key={`${seed}-second`}
            question={ko.practice.dealer.secondQuestion}
            choices={SEAT_CHOICES}
            answer={decision.dealerFromSecond}
            explain={<p>{ko.practice.dealer.result(ko.practice.relative(decision.dealer))}</p>}
          />
          <button type="button" className={buttons.button} onClick={restart}>
            {ko.practice.again}
          </button>
        </>
      )}
    </div>
  )
}
