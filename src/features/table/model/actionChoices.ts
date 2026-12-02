import type { RoundAction } from '../../../engine/game/types'
import type { PlayerView } from '../../../engine/game/view'
import type { Tile, TileKind } from '../../../engine/tiles/tile'
import { ko } from '../../../shared/i18n/ko'
import { actionKey } from './actionKey'

export interface ActionChoice {
  key: string
  action: RoundAction
  label: string
}

type ButtonGroup = 'win' | 'pon' | 'kan' | 'chi' | 'kyuushu' | 'pass'

// 화료를 가장 앞, 넘기기를 가장 뒤에 두어 실수로 화료를 넘기지 않게 한다.
const GROUP_ORDER: readonly ButtonGroup[] = ['win', 'pon', 'kan', 'chi', 'kyuushu', 'pass']

function groupOf(action: RoundAction): ButtonGroup | null {
  switch (action.type) {
    case 'discard':
      return null
    case 'tsumo':
    case 'ron':
      return 'win'
    case 'daiminkan':
    case 'ankan':
    case 'kakan':
      return 'kan'
    default:
      return action.type
  }
}

function kindOfId(hand: readonly Tile[], id: number): TileKind {
  const tile = hand.find((candidate) => candidate.id === id)
  if (tile === undefined) throw new Error(`손에 없는 패로 치할 수 없습니다: ${id}`)
  return tile.kind
}

function detailOf(view: PlayerView, action: RoundAction): string {
  if (action.type === 'chi') return action.tileIds.map((id) => ko.tile(kindOfId(view.hand, id))).join(' ')
  if (action.type === 'ankan' || action.type === 'kakan') return ko.tile(action.kind)
  return ''
}

function labelOf(action: RoundAction): string {
  return groupOf(action) === 'kan' ? ko.action.kan : ko.action[action.type]
}

/** 손패를 눌러 버리는 것 말고 버튼으로 고르는 행동. view.legal 에 있는 것만 만든다. */
export function actionChoices(view: PlayerView): ActionChoice[] {
  const buttons = view.legal.filter((action) => groupOf(action) !== null)
  return GROUP_ORDER.flatMap((group) => {
    const members = buttons.filter((action) => groupOf(action) === group)
    return members.map((action) => {
      // 같은 묶음의 버튼이 여럿일 때만 어느 패로 하는지 덧붙인다.
      const detail = members.length > 1 ? detailOf(view, action) : ''
      const label = detail === '' ? labelOf(action) : `${labelOf(action)} ${detail}`
      return { key: actionKey(action), action, label }
    })
  })
}
