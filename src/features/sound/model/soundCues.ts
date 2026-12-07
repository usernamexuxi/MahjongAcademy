import type { RoundResult } from '../../../engine/game/types'
import type { PlayerView } from '../../../engine/game/view'
import { newCallEvents, type CallEvent } from '../../../shared/lib/callEvents'

/** 탁자에서 소리를 내는 순간. */
export type SoundCue = 'discard' | 'chi' | 'pon' | 'kan' | 'riichi' | 'win' | 'draw'

/** 한 번에 여러 일이 겹치면(리치 선언 타패 등) 더 중요한 소리 하나만 낸다. 앞일수록 중요하다. */
const PRIORITY: readonly SoundCue[] = ['win', 'draw', 'riichi', 'kan', 'pon', 'chi', 'discard']

export interface TableMoment {
  view: PlayerView
  result: RoundResult | null
}

function callCue(event: CallEvent): SoundCue {
  switch (event.type) {
    case 'chi':
    case 'pon':
    case 'riichi':
      return event.type
    default:
      return 'kan'
  }
}

function discardCount(view: PlayerView): number {
  return Object.values(view.ponds).reduce((sum, pond) => sum + pond.length, 0)
}

/** 국이 막 끝났으면 화료인지 유국인지. 결과가 그대로면 null. */
function endCue(before: TableMoment, after: TableMoment): SoundCue | null {
  if (after.result === null || after.result === before.result) return null
  return after.result.type === 'win' ? 'win' : 'draw'
}

/**
 * 두 순간 사이에 낼 소리 하나. 새 국으로 넘어가 버림패가 줄어든 것은 타패가 아니다.
 * 소리 낼 일이 없으면 null.
 */
export function cueBetween(before: TableMoment, after: TableMoment): SoundCue | null {
  const cues: SoundCue[] = newCallEvents(before.view, after.view).map(callCue)
  const ended = endCue(before, after)
  if (ended !== null) cues.push(ended)
  if (discardCount(after.view) > discardCount(before.view)) cues.push('discard')
  return PRIORITY.find((cue) => cues.includes(cue)) ?? null
}
