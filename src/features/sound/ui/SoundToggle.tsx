import { ko } from '../../../shared/i18n/ko'
import buttons from '../../../shared/ui/buttons.module.css'
import type { SoundSetting } from '../model/useTableSound'
import styles from './SoundToggle.module.css'

interface SoundToggleProps {
  sound: SoundSetting
  /** corner = 대국 화면 오른쪽 위의 작은 아이콘(판을 가리지 않게). label = 단계 선택 화면의 글자 버튼. */
  variant: 'corner' | 'label'
}

/** 소리 켜기/끄기. 고른 값은 이 브라우저에 기억한다. */
export function SoundToggle({ sound, variant }: SoundToggleProps) {
  const text = sound.enabled ? ko.sound.on : ko.sound.off
  if (variant === 'label') {
    return (
      <button type="button" className={buttons.button} aria-pressed={sound.enabled} onClick={sound.toggle}>
        {sound.enabled ? ko.sound.iconOn : ko.sound.iconOff} {text}
      </button>
    )
  }
  return (
    <button
      type="button"
      className={`${buttons.button} ${styles.corner}`}
      aria-pressed={sound.enabled}
      aria-label={text}
      title={text}
      onClick={sound.toggle}
    >
      {sound.enabled ? ko.sound.iconOn : ko.sound.iconOff}
    </button>
  )
}
