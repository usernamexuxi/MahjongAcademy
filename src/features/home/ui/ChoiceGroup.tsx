import { useId } from 'react'
import styles from './HomeScreen.module.css'

export interface Choice<T> {
  /** 라디오 value·목록 key 로 쓰는 문자열. */
  key: string
  value: T
  label: string
}

interface ChoiceGroupProps<T> {
  legend: string
  choices: readonly Choice<T>[]
  selected: T
  onSelect(value: T): void
}

/** 라디오 묶음. 묶음 이름(legend)과 각 선택지 label 이 연결되어 화면 낭독기가 읽을 수 있다. */
export function ChoiceGroup<T>({ legend, choices, selected, onSelect }: ChoiceGroupProps<T>) {
  const name = useId()
  return (
    <fieldset className={styles.group}>
      <legend className={styles.legend}>{legend}</legend>
      {choices.map((choice) => (
        <label key={choice.key} className={styles.choice}>
          <input
            type="radio"
            name={name}
            value={choice.key}
            checked={choice.value === selected}
            onChange={() => onSelect(choice.value)}
          />
          {choice.label}
        </label>
      ))}
    </fieldset>
  )
}
