import type { RoundAction } from '../../../engine/game/types'

/** 키 순서가 달라도 같은 행동이면 같은 문자열. 목록 key 와 합법 여부 비교에 쓴다. */
export function actionKey(action: RoundAction): string {
  return JSON.stringify(Object.entries(action).sort(([a], [b]) => (a < b ? -1 : 1)))
}

export function isListed(legal: readonly RoundAction[], action: RoundAction): boolean {
  const key = actionKey(action)
  return legal.some((candidate) => actionKey(candidate) === key)
}
