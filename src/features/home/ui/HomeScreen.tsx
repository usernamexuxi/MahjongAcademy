import { useId, useState, type FormEvent } from 'react'
import type { RuleSet } from '../../../engine/rules/ruleset'
import { ko } from '../../../shared/i18n/ko'
import buttons from '../../../shared/ui/buttons.module.css'
import { DEFAULT_CHOICE, startOptions, type AiLevel, type MatchChoice, type MatchOptions } from '../model/matchOptions'
import { ChoiceGroup, type Choice } from './ChoiceGroup'
import styles from './HomeScreen.module.css'

interface HomeScreenProps {
  onStart(options: MatchOptions): void
  onBack(): void
}

const LENGTH_CHOICES: readonly Choice<RuleSet['length']>[] = [
  { key: 'single', value: 'single', label: ko.home.lengths.single },
  { key: 'east', value: 'east', label: ko.home.lengths.east },
  { key: 'south', value: 'south', label: ko.home.lengths.south },
]

const RED_FIVE_CHOICES: readonly Choice<MatchChoice['redFives']>[] = [
  { key: 'on', value: 3, label: ko.home.on },
  { key: 'off', value: 0, label: ko.home.off },
]

const KUITAN_CHOICES: readonly Choice<boolean>[] = [
  { key: 'on', value: true, label: ko.home.on },
  { key: 'off', value: false, label: ko.home.off },
]

const AI_LEVELS: readonly AiLevel[] = ['weak', 'normal', 'strong', 'strongest', 'human']
const AI_LEVEL_CHOICES: readonly Choice<AiLevel>[] = AI_LEVELS.map((level) => ({ key: level, value: level, label: ko.home.aiLevels[level] }))

export function HomeScreen({ onStart, onBack }: HomeScreenProps) {
  const [choice, setChoice] = useState<MatchChoice>(DEFAULT_CHOICE)
  const headingId = useId()
  const update = (patch: Partial<MatchChoice>) => setChoice((current) => ({ ...current, ...patch }))

  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    onStart(startOptions(choice))
  }

  return (
    <main className={styles.screen}>
      <h1 className={styles.title}>{ko.app.title}</h1>
      <form className={styles.form} aria-labelledby={headingId} onSubmit={submit}>
        <h2 id={headingId} className={styles.heading}>
          {ko.home.heading}
        </h2>
        <ChoiceGroup
          legend={ko.home.length}
          choices={LENGTH_CHOICES}
          selected={choice.length}
          onSelect={(length) => update({ length })}
        />
        <ChoiceGroup
          legend={ko.home.redFives}
          choices={RED_FIVE_CHOICES}
          selected={choice.redFives}
          onSelect={(redFives) => update({ redFives })}
        />
        <ChoiceGroup
          legend={ko.home.kuitan}
          choices={KUITAN_CHOICES}
          selected={choice.kuitan}
          onSelect={(kuitan) => update({ kuitan })}
        />
        <ChoiceGroup
          legend={ko.home.aiLevel}
          choices={AI_LEVEL_CHOICES}
          selected={choice.aiLevel}
          onSelect={(aiLevel) => update({ aiLevel })}
        />
        <button type="submit" className={`${buttons.button} ${buttons.primary}`}>
          {ko.home.start}
        </button>
      </form>
      <button type="button" className={buttons.button} onClick={onBack}>
        {ko.home.backToLevels}
      </button>
    </main>
  )
}
