import type { SoundCue } from './soundCues'

/** 음 하나. 시각은 소리를 낸 순간부터 초 단위. */
export interface Tone {
  frequency: number
  start: number
  duration: number
  wave: OscillatorType
  /** 0~1. 전체 음량에 곱한다. */
  level: number
}

const note = (frequency: number, start: number, duration: number, wave: OscillatorType = 'sine', level = 1): Tone => ({
  frequency,
  start,
  duration,
  wave,
  level,
})

/**
 * 음원 파일 없이 합성하는 소리(설계: 패 놓는 소리와 선언음). 타패는 패가 탁자에 닿는 짧은 「딱」,
 * 선언은 종류마다 음 모양을 달리해 화면을 보지 않아도 구별되게 한다.
 */
export const CUE_TONES: Readonly<Record<SoundCue, readonly Tone[]>> = {
  discard: [note(1400, 0, 0.03, 'triangle', 0.5), note(220, 0, 0.06, 'sine', 0.7)],
  chi: [note(660, 0, 0.09), note(880, 0.09, 0.12)],
  pon: [note(740, 0, 0.08, 'square', 0.35), note(740, 0.11, 0.1, 'square', 0.35)],
  kan: [note(523, 0, 0.08), note(659, 0.08, 0.08), note(784, 0.16, 0.14)],
  riichi: [note(523, 0, 0.1, 'triangle'), note(784, 0.1, 0.1, 'triangle'), note(1046, 0.2, 0.22, 'triangle')],
  win: [note(523, 0, 0.12), note(659, 0.12, 0.12), note(784, 0.24, 0.12), note(1046, 0.36, 0.35)],
  draw: [note(440, 0, 0.18, 'triangle'), note(330, 0.18, 0.3, 'triangle')],
}
