import { HAND_SIZE } from '../../../../engine/game/roundSetup'
import { ko } from '../../../../shared/i18n/ko'

export function HandCountResult() {
  return <p>{ko.tutorial.handCountWhy(HAND_SIZE)}</p>
}

export function NextTurnResult() {
  return <p>{ko.tutorial.nextTurnWhy}</p>
}
