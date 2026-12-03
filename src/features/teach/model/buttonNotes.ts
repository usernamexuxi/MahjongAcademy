import type { RoundAction } from '../../../engine/game/types'
import type { PlayerView } from '../../../engine/game/view'
import type { RuleSet } from '../../../engine/rules/ruleset'
import type { Tile } from '../../../engine/tiles/tile'
import { isOpen } from './handState'
import type { CallOption, TeachNote } from './types'
import { hasReachableYaku, type AfterCall } from './yakuOutlook'

const KAN_SIZE = 4

function tilesOf(view: PlayerView, ids: readonly number[]): Tile[] {
  return view.hand.filter((tile) => ids.includes(tile.id))
}

function without(view: PlayerView, ids: readonly number[]): Tile[] {
  return view.hand.filter((tile) => !ids.includes(tile.id))
}

interface Explained {
  option: CallOption
  /** 손을 여는 울음(치·퐁·대명깡)이면 운 뒤의 손. 아니면 null. */
  after: AfterCall | null
}

function explainCall(view: PlayerView, action: RoundAction): Explained | null {
  const target = view.callTarget
  if (action.type === 'chi' && target !== null) {
    const [a, b] = tilesOf(view, action.tileIds).map((tile) => tile.kind).sort((x, y) => x - y)
    if (a === undefined || b === undefined) return null
    const option: CallOption = { type: 'chi', from: target.seat, called: target.tile.kind, own: [a, b] }
    return { option, after: { hand: without(view, action.tileIds), meld: { kinds: [a, b, target.tile.kind], triplet: false } } }
  }
  if ((action.type === 'pon' || action.type === 'daiminkan') && target !== null) {
    const kind = target.tile.kind
    const used = action.type === 'pon' ? action.tileIds : view.hand.filter((tile) => tile.kind === kind).map((tile) => tile.id)
    const meld = { kinds: Array.from({ length: action.type === 'pon' ? 3 : KAN_SIZE }, () => kind), triplet: true }
    return { option: { type: action.type, called: kind }, after: { hand: without(view, used), meld } }
  }
  return null
}

function explain(view: PlayerView, action: RoundAction): Explained | null {
  switch (action.type) {
    case 'discard':
      return null
    case 'ankan':
    case 'kakan':
      return { option: { type: action.type, kind: action.kind }, after: null }
    case 'ron':
    case 'tsumo':
    case 'kyuushu':
    case 'pass':
      return { option: { type: action.type }, after: null }
    default:
      return explainCall(view, action)
  }
}

/** 같은 뜻의 버튼(빨간 5를 쓰느냐만 다른 퐁·치)은 한 번만 설명한다. */
function distinct(items: readonly Explained[]): Explained[] {
  const seen = new Set<string>()
  return items.filter((item) => {
    const key = JSON.stringify(item.option)
    if (seen.has(key)) return false
    seen.add(key)
    return true
  })
}

/**
 * 지금 화면에 떠 있는 버튼(치·퐁·깡·론·쯔모·리치…)마다 한 줄 설명. 손을 여는 울음이 있으면 멘젠이 깨진다는 것,
 * 그 울음으로 노릴 역이 없어지면 경고를 덧붙인다. 버튼이 사라지면 함께 사라지도록 지금 뷰만으로 만든다.
 */
export function buttonNotes(view: PlayerView, rules: RuleSet): TeachNote[] {
  const explained = distinct(view.legal.flatMap((action) => explain(view, action) ?? []))
  const notes: TeachNote[] = explained.map(({ option }) => ({ type: 'option', option }))
  const opening = explained.filter((item) => item.after !== null)
  if (opening.length > 0 && !isOpen(view)) notes.push({ type: 'callBreaksMenzen' })
  for (const { option, after } of opening) {
    if (after !== null && !hasReachableYaku(view, rules, after)) notes.push({ type: 'callLosesYaku', option })
  }
  if (view.legal.some((action) => action.type === 'discard' && action.riichi)) notes.push({ type: 'riichi' })
  return notes
}
