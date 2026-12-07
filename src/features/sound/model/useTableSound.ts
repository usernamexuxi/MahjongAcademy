import { useCallback, useEffect, useRef, useState } from 'react'
import { cueBetween, type TableMoment } from './soundCues'
import { loadSoundEnabled, saveSoundEnabled } from './soundSetting'
import { playCue, unlockAudio } from './synth'

export interface SoundSetting {
  enabled: boolean
  toggle(): void
}

/** 소리 켜기/끄기. 단계 선택 화면과 대국 화면이 같은 저장값을 읽고 쓴다. */
export function useSoundSetting(): SoundSetting {
  const [enabled, setEnabled] = useState(loadSoundEnabled)
  const toggle = useCallback(() => {
    const next = !enabled
    saveSoundEnabled(next)
    // 버튼 누름은 사용자 조작이라 여기서 깨우면 아이패드에서도 바로 소리가 난다.
    if (next) unlockAudio()
    setEnabled(next)
  }, [enabled])
  return { enabled, toggle }
}

/** 아이패드는 사용자 조작 안에서만 소리 장치를 깨울 수 있어 첫 터치·키 입력에서 깨운다. */
function useUnlockOnFirstGesture(): void {
  useEffect(() => {
    const unlock = () => {
      if (unlockAudio()?.state === 'running') remove()
    }
    const remove = () => {
      window.removeEventListener('pointerdown', unlock)
      window.removeEventListener('keydown', unlock)
    }
    window.addEventListener('pointerdown', unlock)
    window.addEventListener('keydown', unlock)
    return remove
  }, [])
}

/**
 * 탁자 위 일(타패·울음·리치·화료·유국)에 맞춰 소리를 낸다. 순간이 바뀔 때마다 바로 앞과 비교해
 * 소리 하나를 고른다. 꺼 두면 비교만 하고 소리는 내지 않는다.
 */
export function useTableSound(moment: TableMoment): SoundSetting {
  const setting = useSoundSetting()
  const previous = useRef(moment)
  useUnlockOnFirstGesture()

  const { view, result } = moment
  const { enabled } = setting
  useEffect(() => {
    const before = previous.current
    const after = { view, result }
    previous.current = after
    if (!enabled) return
    const cue = cueBetween(before, after)
    if (cue !== null) playCue(cue)
  }, [view, result, enabled])

  return setting
}
