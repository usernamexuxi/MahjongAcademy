import type { MatchState } from '../../../engine/game/match'
import type { RoundAction } from '../../../engine/game/types'
import type { TileKind } from '../../../engine/tiles/tile'
import { ko } from '../../../shared/i18n/ko'
import type { Mistake, TurnReview } from './reviewTypes'

const r = ko.review

function names(kinds: readonly TileKind[]): string {
  return kinds.map((kind) => ko.tile(kind)).join('·')
}

/** 같은 뜻의 행동(빨간 5 여부만 다른 퐁·치)은 한 번만 적는다. */
function actionName(action: RoundAction): string {
  switch (action.type) {
    case 'discard':
      return action.riichi ? ko.action.riichi : ko.action.discard
    default:
      return ko.action[action.type]
  }
}

export function roundTitle(end: MatchState): string {
  return r.roundLabel(ko.table.round(end.roundWind, end.roundNumber), end.honba)
}

export type Verdict = keyof typeof r.verdict

export function verdictOf(turn: TurnReview): Verdict {
  if (turn.decision.timedOut) return 'timedOut'
  if (turn.agrees === null) return 'unjudged'
  return turn.agrees ? 'same' : 'different'
}

function discardLines(turn: Extract<TurnReview, { type: 'discard' }>): string[] {
  const tile = ko.tile(turn.tile.kind)
  const lines = [turn.riichi ? r.riichiDiscarded(tile) : r.discarded(tile)]
  const { advice, best } = turn
  if (advice === null || best === null) return [...lines, r.noAdvice]
  lines.push(r.coachPick(ko.tile(advice.kind), ko.teach.coach.reasons[advice.reason](ko.tile(advice.kind))))
  const others = advice.equallyGood.filter((kind) => kind !== advice.kind)
  if (others.length > 0) lines.push(r.alsoGood(names(others)))
  lines.push(r.outlookMine(turn.mine.shanten, turn.mine.incoming), r.outlookBest(best.shanten, best.incoming))
  return lines
}

function callLines(turn: Extract<TurnReview, { type: 'call' }>): string[] {
  const { view, action } = turn.decision
  const offered = [...new Set(view.legal.map(actionName))].join(' · ')
  const lines: string[] = []
  const target = view.callTarget
  if (target !== null) lines.push(r.target(ko.table.seatNames[target.seat], ko.tile(target.tile.kind)))
  lines.push(r.offered(offered), r.chose(actionName(action)), r.callAdvice[turn.advice.reason])
  return lines
}

/** 한 차례의 풀이 문장. */
export function turnLines(turn: TurnReview): string[] {
  const lines = turn.type === 'discard' ? discardLines(turn) : callLines(turn)
  return turn.decision.timedOut ? [r.timedOutNote, ...lines] : lines
}

export function mistakeLine(mistake: Mistake): string {
  switch (mistake.type) {
    case 'missedWin':
      return r.mistakes.missedWin(mistake.turn)
    case 'shantenLoss':
      return r.mistakes.shantenLoss(mistake.turn, mistake.mine, mistake.best)
    case 'dealInWithGenbutsu':
      return r.mistakes.dealIn(mistake.turn, ko.tile(mistake.tile), ko.table.seatNames[mistake.riichiSeat], names(mistake.safe))
    case 'dealInSafer':
      return r.mistakes.dealInSafer({
        turn: mistake.turn,
        tile: ko.tile(mistake.tile),
        seat: ko.table.seatNames[mistake.riichiSeat],
        tier: ko.defense.tiers[mistake.tier],
        safer: names(mistake.safer),
        saferTier: ko.defense.tiers[mistake.saferTier],
      })
  }
}
