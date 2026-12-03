import type { RoundAction } from '../../../engine/game/types'
import type { PlayerView } from '../../../engine/game/view'
import type { Tile } from '../../../engine/tiles/tile'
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

function tileOfId(hand: readonly Tile[], id: number): Tile {
  const tile = hand.find((candidate) => candidate.id === id)
  if (tile === undefined) throw new Error(`손에 없는 패로 울 수 없습니다: ${id}`)
  return tile
}

/** 치·퐁이 손의 어느 패를 내는지. 빨간 5를 쓰는 쪽에만 표시를 붙여 같은 문구의 버튼이 둘 생기지 않게 한다. */
function callDetail(view: PlayerView, tileIds: readonly number[], withNames: boolean): string {
  const tiles = tileIds.map((id) => tileOfId(view.hand, id))
  const names = withNames ? tiles.map((tile) => ko.tile(tile.kind)) : []
  const red = tiles.some((tile) => tile.red) ? [ko.action.withRedFive] : []
  return [...names, ...red].join(' ')
}

function detailOf(view: PlayerView, action: RoundAction): string {
  if (action.type === 'chi') return callDetail(view, action.tileIds, true)
  // 퐁은 같은 패 둘이라 패 이름 대신 빨간 5를 쓰는지만 가린다.
  if (action.type === 'pon') return callDetail(view, action.tileIds, false)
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
