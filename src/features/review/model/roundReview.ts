import { dangerAgainst, tierRank } from '../../../ai/danger'
import type { RoundState, Seat } from '../../../engine/game/types'
import type { TileKind } from '../../../engine/tiles/tile'
import type { Mistake, RoundRecord, RoundReview, TurnReview } from './reviewTypes'
import { reviewTurn, turnMistakes } from './turnReview'

type DiscardTurn = Extract<TurnReview, { type: 'discard' }>

function lastDiscard(turns: readonly TurnReview[]): DiscardTurn | null {
  const discards = turns.filter((turn): turn is DiscardTurn => turn.type === 'discard')
  return discards[discards.length - 1] ?? null
}

function discardableKinds(turn: DiscardTurn): Set<TileKind> {
  const { view } = turn.decision
  const ids = new Set(view.legal.flatMap((action) => (action.type === 'discard' ? [action.tileId] : [])))
  return new Set(view.hand.filter((tile) => ids.has(tile.id)).map((tile) => tile.kind))
}

/**
 * 리치한 사람에게 방총한 타패 하나를 그때의 뷰로 본다. 그 사람의 현물을 들고 있었으면 현물 실수로,
 * 아니면 위험도 모델로 더 안전한 단계의 패가 있었을 때만 짚는다(근거가 같은 단계끼리는 운이다).
 */
function dealInAgainst(last: DiscardTurn, riichiSeat: Seat): Mistake | null {
  const { view } = last.decision
  const options = [...discardableKinds(last)].sort((a, b) => a - b)
  const pond = new Set(view.ponds[riichiSeat].map((entry) => entry.tile.kind))
  const genbutsu = options.filter((kind) => pond.has(kind))
  const base = { turn: last.number, tile: last.tile.kind, riichiSeat }
  if (genbutsu.length > 0) return { type: 'dealInWithGenbutsu', ...base, safe: genbutsu }
  const rated = options.map((kind) => ({ kind, tier: dangerAgainst(view, riichiSeat, kind).tier }))
  const tier = dangerAgainst(view, riichiSeat, last.tile.kind).tier
  const safest = rated.reduce((best, entry) => (tierRank(entry.tier) < tierRank(best.tier) ? entry : best), { kind: last.tile.kind, tier })
  if (tierRank(safest.tier) >= tierRank(tier)) return null
  const saferTier = safest.tier
  const safer = rated.filter((entry) => entry.tier === saferTier).map((entry) => entry.kind)
  return { type: 'dealInSafer', ...base, tier, safer, saferTier }
}

function dealInMistake(turns: readonly TurnReview[], end: RoundState): Mistake | null {
  const last = lastDiscard(turns)
  const result = end.result
  if (last === null || last.decision.timedOut || result?.type !== 'win' || end.lastDiscard?.tile.id !== last.tile.id) return null
  const { view } = last.decision
  for (const win of result.wins) {
    if (win.from !== view.seat || view.riichi[win.seat] === 'none') continue
    const mistake = dealInAgainst(last, win.seat)
    if (mistake !== null) return mistake
  }
  return null
}

/** 끝난 국 하나의 복기. 끝나지 않았으면 null. */
export function reviewRound(record: RoundRecord): RoundReview | null {
  if (record.end === null) return null
  const turns = record.decisions.map((decision, index) => reviewTurn(decision, index + 1))
  const judged = turns.filter((turn) => turn.agrees !== null)
  const dealIn = dealInMistake(turns, record.end.round)
  const mistakes = [...turnMistakes(turns), ...(dealIn === null ? [] : [dealIn])].sort((a, b) => a.turn - b.turn)
  return {
    index: record.index,
    end: record.end,
    turns,
    judged: judged.length,
    agreed: judged.filter((turn) => turn.agrees === true).length,
    mistakes,
  }
}
