import { useState } from 'react'
import { createRng } from '../../../engine/tiles/rng'
import { ko } from '../../../shared/i18n/ko'
import buttons from '../../../shared/ui/buttons.module.css'
import { rollDice, SEAT_OFFSETS } from '../model/dice'
import { breakWall, dealtTiles } from '../model/tableSetup'
import { ChoiceQuestion, DiceView } from './parts'
import { newSeed } from './seed'
import styles from './TableProcedure.module.css'

const WALL_CHOICES = SEAT_OFFSETS.map((offset) => ({
  value: offset,
  label: ko.practice.deal.wallOption(ko.practice.seatName(offset)),
}))

const DEALER_TILES = dealtTiles(true)
const COUNT_CHOICES = [dealtTiles(false), DEALER_TILES].map((n) => ({ value: n, label: ko.practice.deal.countOption(n) }))

/** 친이 주사위로 배패를 시작할 패산을 정하고, 몇 장을 받는지 확인한다. */
export function DealStep() {
  const [seed, setSeed] = useState(newSeed)
  const [rolled, setRolled] = useState(false)
  const [wallAnswered, setWallAnswered] = useState(false)
  const wall = breakWall(rollDice(createRng(seed)))
  const restart = () => {
    setSeed(newSeed())
    setRolled(false)
    setWallAnswered(false)
  }
  return (
    <div className={styles.panel}>
      <p>{ko.practice.deal.build}</p>
      <p>{ko.practice.deal.howTo}</p>
      {!rolled ? (
        <button type="button" className={`${buttons.button} ${buttons.primary}`} onClick={() => setRolled(true)}>
          {ko.practice.dice.roll}
        </button>
      ) : (
        <>
          <DiceView dice={wall.dice} />
          <ChoiceQuestion
            key={`${seed}-wall`}
            question={ko.practice.deal.wallQuestion}
            choices={WALL_CHOICES}
            answer={wall.wallOwner}
            explain={<p>{ko.practice.deal.split(wall.stacksFromRight)}</p>}
            onAnswered={() => setWallAnswered(true)}
          />
        </>
      )}
      {wallAnswered && (
        <>
          <ChoiceQuestion
            key={`${seed}-count`}
            question={ko.practice.deal.countQuestion}
            choices={COUNT_CHOICES}
            answer={DEALER_TILES}
            explain={<p>{ko.practice.deal.countExplain}</p>}
          />
          <button type="button" className={buttons.button} onClick={restart}>
            {ko.practice.again}
          </button>
        </>
      )}
    </div>
  )
}
