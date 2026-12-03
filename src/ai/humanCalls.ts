import type { RoundAction } from '../engine/game/types'
import type { PlayerView } from '../engine/game/view'
import { isYaochu, type Tile } from '../engine/tiles/tile'
import { shantenOf, yakuhaiKinds } from './eval'
import { callImproves, decideResponse, preferredPon } from './normal'

type Call = Extract<RoundAction, { type: 'pon' } | { type: 'chi' }>

/** 남은 손에 끝패·자패가 이만큼까지는 있어도 다음 타패들로 정리해 탕야오를 만들 수 있다고 본다. */
const TANYAO_LEFTOVERS = 1

function isCall(action: RoundAction): action is Call {
  return action.type === 'pon' || action.type === 'chi'
}

/** 울고 나면 쿠이탕으로 역이 생길 손: 울음은 모두 2~8 이고 남은 손의 끝패·자패가 적다. */
function tanyaoReady(view: PlayerView, call: Call, target: Tile): boolean {
  if (!view.kuitan) return false
  const melded = [...view.melds[view.seat].flatMap((meld) => meld.tiles), target]
  if (melded.some((tile) => isYaochu(tile.kind))) return false
  const rest = view.hand.filter((tile) => !call.tileIds.includes(tile.id))
  return rest.filter((tile) => isYaochu(tile.kind)).length <= TANYAO_LEFTOVERS
}

function tanyaoCall(view: PlayerView, target: Tile): RoundAction | undefined {
  return view.legal.find((action) => isCall(action) && tanyaoReady(view, action, target) && callImproves(view, action.tileIds))
}

/** 역패 퐁은 손이 나빠지지만 않으면 한다(한 번 넘기면 다시 나오지 않을 수 있어서 서두른다). */
function eagerYakuhaiPon(view: PlayerView, target: Tile): RoundAction | undefined {
  const pon = preferredPon(view)
  if (pon === undefined || !yakuhaiKinds(view).has(target.kind)) return undefined
  const meldCount = view.melds[view.seat].length
  const rest = view.hand.filter((tile) => !pon.tileIds.includes(tile.id))
  return shantenOf(rest, meldCount + 1) <= shantenOf(view.hand, meldCount) ? pon : undefined
}

/** 울기 좋아함: 역패는 보이는 대로 퐁하고, 탕야오가 되는 울음도 한다. */
export function eagerResponse(view: PlayerView): RoundAction {
  const target = view.callTarget
  if (target === null) return decideResponse(view)
  return eagerYakuhaiPon(view, target.tile) ?? tanyaoCall(view, target.tile) ?? decideResponse(view)
}

/** 빠른 화료형: 손이 나아지는 탕야오·역패 울음을 한다. */
export function quickResponse(view: PlayerView): RoundAction {
  const target = view.callTarget
  if (target === null) return decideResponse(view)
  return tanyaoCall(view, target.tile) ?? decideResponse(view)
}

/** 리치 좋아함: 멘젠을 지켜 리치하려고 울지 않는다. */
export function menzenResponse(view: PlayerView): RoundAction {
  const pass = view.legal.find((action) => action.type === 'pass')
  if (pass === undefined) throw new Error('응답 단계인데 넘김 선택지가 없습니다')
  return pass
}
