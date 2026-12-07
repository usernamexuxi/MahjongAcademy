/** 소리 켜기/끄기만 담는다. 값이 바뀌면 키의 판 번호를 올린다. */
export const SOUND_STORAGE_KEY = 'riichi-mahjong.sound.v1'

const ON = 'on'
const OFF = 'off'

export type SettingStore = Pick<Storage, 'getItem' | 'setItem'>

/** 사생활 보호 모드·저장소 차단에서는 localStorage 를 읽는 것만으로 예외가 나므로 그때는 null. */
function browserStore(): SettingStore | null {
  try {
    return typeof localStorage === 'undefined' ? null : localStorage
  } catch {
    return null
  }
}

/** 저장된 값이 없거나 읽지 못하면 켜 둔다(설계: 소리는 기본으로 나고 끌 수 있다). */
export function loadSoundEnabled(store: SettingStore | null = browserStore()): boolean {
  if (store === null) return true
  try {
    return store.getItem(SOUND_STORAGE_KEY) !== OFF
  } catch {
    return true
  }
}

/** 저장했으면 true. 막혀 있으면 이번 화면에서만 따른다. */
export function saveSoundEnabled(enabled: boolean, store: SettingStore | null = browserStore()): boolean {
  if (store === null) return false
  try {
    store.setItem(SOUND_STORAGE_KEY, enabled ? ON : OFF)
    return true
  } catch {
    return false
  }
}
