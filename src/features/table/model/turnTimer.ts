import type { RoundAction } from '../../../engine/game/types'
import type { PlayerView } from '../../../engine/game/view'
import { actionKey } from './actionKey'

/** 시간 제한 없음. */
export const NO_TIME_LIMIT = 0

/**
 * 시간이 다 됐을 때 대신 하는 행동. 울기 창이면 넘기기, 버릴 차례면 쯔모패(울고 난 뒤라 쯔모패가 없으면
 * 손의 맨 오른쪽 패)를 리치 없이 버린다. 화료·깡·리치는 사람이 고를 일이라 대신 하지 않는다.
 * 고를 것이 없으면 null.
 */
export function timeoutAction(view: PlayerView): RoundAction | null {
  const pass = view.legal.find((action) => action.type === 'pass')
  if (pass !== undefined) return pass
  const discards = view.legal.filter(
    (action): action is Extract<RoundAction, { type: 'discard' }> => action.type === 'discard' && !action.riichi,
  )
  const drawnId = view.drawn?.id
  const tsumogiri = discards.find((action) => action.tileId === drawnId)
  return tsumogiri ?? discards.at(-1) ?? null
}

/**
 * 사람이 고를 차례 하나를 가리키는 문자열. 상대가 선언 응답만 바꿔도 뷰 객체는 새로 생기므로,
 * 뷰가 아니라 이 값이 바뀔 때만 시계를 다시 잰다. 시간 잴 차례가 아니면 null.
 */
export function decisionKey(view: PlayerView): string | null {
  if (timeoutAction(view) === null) return null
  const discarded = Object.values(view.ponds).reduce((sum, pond) => sum + pond.length, 0)
  return [discarded, view.drawn?.id ?? '-', view.callTarget?.tile.id ?? '-', view.legal.map(actionKey).join(',')].join('|')
}

/** 남은 초. 0 아래로 내려가지 않고 올림이라 「0초」는 이미 끝난 때만 보인다. */
export function secondsLeft(startedAt: number, now: number, limitSeconds: number): number {
  const remainingMs = limitSeconds * 1000 - (now - startedAt)
  return Math.max(0, Math.ceil(remainingMs / 1000))
}
