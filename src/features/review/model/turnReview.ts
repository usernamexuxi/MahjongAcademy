import type { RoundAction } from '../../../engine/game/types'
import { coachAdvice } from '../../teach'
import { callAdvice, canWin, followsCallAdvice } from './callAdvice'
import { adviceOutlook, outlookAfter } from './discardOutlook'
import type { Decision, Mistake, TurnReview } from './reviewTypes'

type DiscardAction = Extract<RoundAction, { type: 'discard' }>

function reviewDiscard(decision: Decision, action: DiscardAction, number: number): TurnReview {
  const { view } = decision
  const tile = view.hand.find((candidate) => candidate.id === action.tileId)
  if (tile === undefined) throw new Error('기록된 타패가 그때 손에 없습니다')
  const advice = coachAdvice(view)
  return {
    type: 'discard',
    number,
    decision,
    tile,
    riichi: action.riichi,
    advice,
    mine: outlookAfter(view, tile),
    best: advice === null ? null : adviceOutlook(advice),
    agrees: advice === null || decision.timedOut ? null : advice.equallyGood.includes(tile.kind),
  }
}

/** 내 선택 하나를 그때의 뷰만으로 평가한다. 화료할 수 있던 차례는 무엇을 했든 화료 판단으로 본다. number 는 1부터. */
export function reviewTurn(decision: Decision, number: number): TurnReview {
  const { view, action } = decision
  if (action.type === 'discard' && !canWin(view)) return reviewDiscard(decision, action, number)
  const advice = callAdvice(view)
  return { type: 'call', number, decision, advice, agrees: decision.timedOut ? null : followsCallAdvice(advice, action) }
}

function mistakeOf(turn: TurnReview): Mistake | null {
  if (turn.decision.timedOut) return null
  if (turn.type === 'call') return turn.advice.advice === 'win' && turn.agrees === false ? { type: 'missedWin', turn: turn.number } : null
  if (turn.best === null || turn.mine.shanten <= turn.best.shanten) return null
  return { type: 'shantenLoss', turn: turn.number, mine: turn.mine.shanten, best: turn.best.shanten }
}

/** 차례 하나만 보고 알 수 있는 큰 실수: 화료를 넘김, 완성에서 멀어지는 타패. */
export function turnMistakes(turns: readonly TurnReview[]): Mistake[] {
  return turns.flatMap((turn) => {
    const mistake = mistakeOf(turn)
    return mistake === null ? [] : [mistake]
  })
}
