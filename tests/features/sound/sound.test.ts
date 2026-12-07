import { describe, expect, test } from 'vitest'
import type { RoundResult } from '../../../src/engine/game/types'
import { toPlayerView, type PlayerView } from '../../../src/engine/game/view'
import { cueBetween, type SoundCue, type TableMoment } from '../../../src/features/sound/model/soundCues'
import { loadSoundEnabled, saveSoundEnabled, SOUND_STORAGE_KEY, type SettingStore } from '../../../src/features/sound/model/soundSetting'
import { CUE_TONES } from '../../../src/features/sound/model/tones'
import { NOTEN_A, NOTEN_B, NOTEN_C, startRound, tsumogiri } from '../../engine/game/roundHelpers'

const HANDS = { 0: NOTEN_A, 1: NOTEN_B, 2: NOTEN_C, 3: NOTEN_A }

function firstTurn(): PlayerView {
  return toPlayerView(startRound({ hands: HANDS, draws: '5s' }), 0)
}

function afterDiscard(): PlayerView {
  return toPlayerView(tsumogiri(startRound({ hands: HANDS, draws: '5s' })), 0)
}

const at = (view: PlayerView, result: RoundResult | null = null): TableMoment => ({ view, result })

/** 1번 자리가 0번 자리의 첫 버림패를 퐁한 것처럼 만든 뷰. */
function withPon(view: PlayerView): PlayerView {
  const [discarded] = view.ponds[0]
  if (discarded === undefined) throw new Error('버림패가 없습니다')
  const ponds = { ...view.ponds, 0: [{ ...discarded, called: true }] }
  const pon = { type: 'pon' as const, tiles: [discarded.tile, discarded.tile, discarded.tile], calledFrom: 0 as const }
  return { ...view, ponds, melds: { ...view.melds, 1: [pon] } }
}

const WIN: RoundResult = { type: 'win', wins: [], deltas: { 0: 0, 1: 0, 2: 0, 3: 0 } }
const EXHAUSTIVE: RoundResult = { type: 'exhaustive', tenpai: [], nagashi: [], deltas: { 0: 0, 1: 0, 2: 0, 3: 0 } }

describe('cueBetween — 낼 소리 하나 고르기', () => {
  test('누가 패를 버리면 타패 소리', () => {
    expect(cueBetween(at(firstTurn()), at(afterDiscard()))).toBe('discard')
  })

  test('아무 일도 없으면 소리를 내지 않는다', () => {
    const view = firstTurn()
    expect(cueBetween(at(view), at({ ...view }))).toBeNull()
  })

  test('울음은 타패보다 앞선다', () => {
    const before = afterDiscard()
    expect(cueBetween(at(firstTurn()), at(withPon(before)))).toBe('pon')
  })

  test('리치 선언 타패는 리치 소리 하나만 낸다', () => {
    const after = afterDiscard()
    const riichi = { ...after, riichi: { ...after.riichi, 0: 'riichi' as const } }
    expect(cueBetween(at(firstTurn()), at(riichi))).toBe('riichi')
  })

  test('국이 끝나면 화료·유국을 가려 낸다', () => {
    const view = afterDiscard()
    expect(cueBetween(at(view), at(view, WIN))).toBe('win')
    expect(cueBetween(at(view), at(view, EXHAUSTIVE))).toBe('draw')
    expect(cueBetween(at(view, WIN), at(view, WIN))).toBeNull()
  })

  test('새 국으로 넘어가 버림패가 줄어든 것은 타패가 아니다', () => {
    expect(cueBetween(at(afterDiscard()), at(firstTurn()))).toBeNull()
  })
})

describe('CUE_TONES', () => {
  test('모든 소리에 음이 있고, 길이·음량이 들리는 범위이며 1초 안에 끝난다', () => {
    for (const [cue, tones] of Object.entries(CUE_TONES) as [SoundCue, typeof CUE_TONES[SoundCue]][]) {
      expect(tones.length, cue).toBeGreaterThan(0)
      for (const tone of tones) {
        expect(tone.duration, cue).toBeGreaterThan(0)
        expect(tone.level, cue).toBeGreaterThan(0)
        expect(tone.level, cue).toBeLessThanOrEqual(1)
        expect(tone.frequency, cue).toBeGreaterThanOrEqual(20)
        expect(tone.start + tone.duration, cue).toBeLessThan(1)
      }
    }
  })

  test('선언마다 소리 모양이 달라 귀로 구별된다', () => {
    const shapes = Object.values(CUE_TONES).map((tones) => JSON.stringify(tones))
    expect(new Set(shapes).size).toBe(shapes.length)
  })
})

function memoryStore(): SettingStore & { data: Map<string, string> } {
  const data = new Map<string, string>()
  return { data, getItem: (key) => data.get(key) ?? null, setItem: (key, value) => void data.set(key, value) }
}

describe('소리 켜기/끄기 기억', () => {
  test('저장된 값이 없으면 켜져 있고, 끄면 다음에도 꺼진 채로 읽힌다', () => {
    const store = memoryStore()
    expect(loadSoundEnabled(store)).toBe(true)
    expect(saveSoundEnabled(false, store)).toBe(true)
    expect(store.data.get(SOUND_STORAGE_KEY)).toBe('off')
    expect(loadSoundEnabled(store)).toBe(false)
    saveSoundEnabled(true, store)
    expect(loadSoundEnabled(store)).toBe(true)
  })

  test('저장소가 막혀 있으면 켜진 채로 두고 저장 실패를 알린다', () => {
    const blocked: SettingStore = {
      getItem: () => {
        throw new Error('blocked')
      },
      setItem: () => {
        throw new Error('blocked')
      },
    }
    expect(loadSoundEnabled(blocked)).toBe(true)
    expect(saveSoundEnabled(false, blocked)).toBe(false)
    expect(loadSoundEnabled(null)).toBe(true)
  })
})

describe('소리 버튼 자리', () => {
  test('단계 선택 화면에 글자 버튼, 대국 화면에는 오른쪽 위 아이콘(글자는 읽기용 이름으로만)', async () => {
    const { renderToStaticMarkup } = await import('react-dom/server')
    const { createElement } = await import('react')
    const { LevelSelectScreen } = await import('../../../src/features/levels')
    const { TableScreen } = await import('../../../src/features/table')
    const { ko } = await import('../../../src/shared/i18n/ko')
    const noop = () => undefined
    const menu = renderToStaticMarkup(
      createElement(LevelSelectScreen, { onTutorial: noop, onDrills: noop, onProcedure: noop, onMatch: noop, onFreeMatch: noop, onStats: noop }),
    )
    expect(menu).toContain(`${ko.sound.iconOn} ${ko.sound.on}`)
    const options = { length: 'east', redFives: 3, kuitan: true, aiLevel: 'normal', teach: false, hints: false, showDanger: false, timeLimit: 0, seed: 1 } as const
    const table = renderToStaticMarkup(createElement(TableScreen, { options, onMatchEnd: noop }))
    expect(table).toContain(`aria-label="${ko.sound.on}"`)
    expect(table).toContain(`>${ko.sound.iconOn}<`)
    expect(table).not.toContain(`>${ko.sound.iconOn} ${ko.sound.on}<`)
  })
})
