import { yakuhaiKinds } from '../../../ai/eval'
import type { RoundAction } from '../../../engine/game/types'
import type { PlayerView } from '../../../engine/game/view'
import type { CallAdvice } from './reviewTypes'

const CLAIM_TYPES: readonly RoundAction['type'][] = ['chi', 'pon', 'daiminkan']
const WIN_TYPES: readonly RoundAction['type'][] = ['tsumo', 'ron']

export function canWin(view: PlayerView): boolean {
  return view.legal.some((action) => WIN_TYPES.includes(action.type))
}

export function isWin(action: RoundAction): boolean {
  return WIN_TYPES.includes(action.type)
}

function isOpen(view: PlayerView): boolean {
  return view.melds[view.seat].some((meld) => meld.type !== 'ankan')
}

/**
 * 초보에게 줄 만한 간단한 울기 기준만 쓴다: 화료 > 역패 퐁 > 멘젠이면 넘기기. 이미 운 손의 치·퐁과 깡은
 * 손 모양·점수 상황에 따라 답이 갈려 단정하지 않는다(틀린 기준으로 실수라 하면 더 해롭다).
 */
export function callAdvice(view: PlayerView): CallAdvice {
  if (canWin(view)) return { advice: 'win', reason: 'win' }
  const target = view.callTarget
  const claimable = view.legal.some((action) => CLAIM_TYPES.includes(action.type))
  if (target === null || !claimable) return { advice: null, reason: 'kan' }
  const canPon = view.legal.some((action) => action.type === 'pon')
  if (canPon && yakuhaiKinds(view).has(target.tile.kind)) return { advice: 'call', reason: 'yakuhai' }
  if (!isOpen(view)) return { advice: 'pass', reason: 'keepMenzen' }
  return { advice: null, reason: 'openHand' }
}

/** 권한 것과 같은가. 평가하지 않는 차례면 null. */
export function followsCallAdvice(advice: CallAdvice, action: RoundAction): boolean | null {
  switch (advice.advice) {
    case null:
      return null
    case 'win':
      return isWin(action)
    case 'call':
      return action.type === 'pon' || action.type === 'daiminkan'
    case 'pass':
      return action.type === 'pass'
  }
}
