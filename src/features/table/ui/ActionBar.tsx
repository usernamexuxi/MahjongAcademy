import type { RoundAction } from '../../../engine/game/types'
import { ko } from '../../../shared/i18n/ko'
import type { ActionChoice } from '../model/actionChoices'
import type { HandChoices } from '../model/useHandChoices'
import styles from './ActionBar.module.css'
import buttons from '../../../shared/ui/buttons.module.css'

interface ActionBarProps {
  choices: readonly ActionChoice[]
  hand: HandChoices
  onAct(action: RoundAction): void
}

export function ActionBar({ choices, hand, onAct }: ActionBarProps) {
  if (hand.riichiMode) {
    return (
      <div className={styles.bar}>
        <p className={styles.prompt}>{ko.table.chooseRiichiDiscard}</p>
        <button type="button" className={buttons.button} onClick={hand.cancelRiichi}>
          {ko.table.cancel}
        </button>
      </div>
    )
  }

  return (
    <div className={styles.bar}>
      {hand.canRiichi && (
        <button type="button" className={buttons.button} title={ko.action.riichi} onClick={hand.startRiichi}>
          {ko.action.riichi}
        </button>
      )}
      {choices.map((choice) => (
        <button
          key={choice.key}
          type="button"
          className={choice.action.type === 'pass' ? buttons.button : `${buttons.button} ${buttons.primary}`}
          title={choice.label}
          onClick={() => onAct(choice.action)}
        >
          {choice.label}
        </button>
      ))}
    </div>
  )
}
