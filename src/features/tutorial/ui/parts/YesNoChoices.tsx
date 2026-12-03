import buttons from '../../../../shared/ui/buttons.module.css'
import styles from '../Tutorial.module.css'

interface YesNoChoicesProps {
  yes: string
  no: string
  disabled: boolean
  onPick(answer: boolean): void
}

export function YesNoChoices({ yes, no, disabled, onPick }: YesNoChoicesProps) {
  return (
    <div className={styles.choices}>
      <button type="button" className={buttons.button} disabled={disabled} onClick={() => onPick(true)}>
        {yes}
      </button>
      <button type="button" className={buttons.button} disabled={disabled} onClick={() => onPick(false)}>
        {no}
      </button>
    </div>
  )
}
