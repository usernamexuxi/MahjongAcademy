import { ko } from '../../../shared/i18n/ko'
import buttons from '../../../shared/ui/buttons.module.css'
import type { TableSound } from '../model/useTableSound'

/** 소리 켜기/끄기. 고른 값은 이 브라우저에 기억한다. */
export function SoundToggle({ sound }: { sound: TableSound }) {
  return (
    <button type="button" className={buttons.button} aria-pressed={sound.enabled} onClick={sound.toggle}>
      {sound.enabled ? ko.sound.on : ko.sound.off}
    </button>
  )
}
