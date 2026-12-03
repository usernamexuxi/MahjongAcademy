import { EMPTY_STATS } from './statsReducer'
import type { StatsData } from './statsTypes'
import { parseStats } from './statsValidation'

/** 자료 모양을 바꾸면 키의 판 번호를 올린다. 옛 자료는 읽지 않고 남겨 둔다. */
export const STATS_STORAGE_KEY = 'riichi-mahjong.stats.v1'

export type KeyValueStore = Pick<Storage, 'getItem' | 'setItem' | 'removeItem'>

/**
 * 브라우저 저장소. 사생활 보호 모드·저장소 차단에서는 localStorage 를 읽는 것만으로 예외가 나므로
 * 그때는 null 로 보고 기록 없이 대국을 계속한다.
 */
export function browserStore(): KeyValueStore | null {
  try {
    return typeof localStorage === 'undefined' ? null : localStorage
  } catch {
    return null
  }
}

export function loadStats(store: KeyValueStore | null = browserStore()): StatsData {
  if (store === null) return EMPTY_STATS
  try {
    const text = store.getItem(STATS_STORAGE_KEY)
    return text === null ? EMPTY_STATS : parseStats(JSON.parse(text))
  } catch {
    // 읽지 못한 기록(깨진 JSON·차단)은 없는 것으로 본다. 통계는 부가 기능이라 대국을 막지 않는다.
    return EMPTY_STATS
  }
}

/** 저장했으면 true. 용량 초과·차단이면 false — 화면은 그래도 계속 간다. */
export function saveStats(data: StatsData, store: KeyValueStore | null = browserStore()): boolean {
  if (store === null) return false
  try {
    store.setItem(STATS_STORAGE_KEY, JSON.stringify(data))
    return true
  } catch {
    return false
  }
}

export function clearStats(store: KeyValueStore | null = browserStore()): boolean {
  if (store === null) return false
  try {
    store.removeItem(STATS_STORAGE_KEY)
    return true
  } catch {
    return false
  }
}
