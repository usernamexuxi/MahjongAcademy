import type { SoundCue } from './soundCues'
import { CUE_TONES } from './tones'

/** 다른 화면 소리를 덮지 않을 만큼 작게. */
const MASTER_LEVEL = 0.18
/** 음 끝을 바로 끊으면 「틱」 잡음이 나서 잠깐 줄여 끝낸다. */
const RELEASE_SECONDS = 0.02

let context: AudioContext | null = null

/**
 * 소리 장치를 준비한다. 아이패드 Safari 는 사용자 조작 안에서 만들거나 깨워야 소리가 나서
 * 첫 터치·소리 버튼에서 부른다. 이 브라우저에 Web Audio 가 없으면 null.
 */
export function unlockAudio(): AudioContext | null {
  if (context === null) {
    if (typeof AudioContext === 'undefined') return null
    context = new AudioContext()
  }
  if (context.state === 'suspended') {
    // 깨우지 못하면(조작 밖에서 부른 경우) 다음 터치에서 다시 부른다. 소리는 부가 기능이라 대국을 막지 않는다.
    context.resume().catch(() => undefined)
  }
  return context
}

export function playCue(cue: SoundCue): void {
  const audio = context
  if (audio === null || audio.state !== 'running') return
  const now = audio.currentTime
  for (const tone of CUE_TONES[cue]) {
    const oscillator = audio.createOscillator()
    const gain = audio.createGain()
    const start = now + tone.start
    const end = start + tone.duration
    oscillator.type = tone.wave
    oscillator.frequency.setValueAtTime(tone.frequency, start)
    gain.gain.setValueAtTime(MASTER_LEVEL * tone.level, start)
    gain.gain.linearRampToValueAtTime(0, end + RELEASE_SECONDS)
    oscillator.connect(gain).connect(audio.destination)
    oscillator.start(start)
    oscillator.stop(end + RELEASE_SECONDS)
  }
}
