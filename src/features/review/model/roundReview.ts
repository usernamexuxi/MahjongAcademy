import type { RoundState } from '../../../engine/game/types'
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
 * 리치한 사람에게 론당했는데, 그 순간 그 사람이 이미 버린 패(현물 — 그 사람에게는 절대 론당하지 않는다)를
 * 버릴 수 있었다. 위험도 모델 없이도 틀림없이 말할 수 있는 수비 실수만 짚는다.
 */
function dealInMistake(turns: readonly TurnReview[], end: RoundState): Mistake | null {
  const last = lastDiscard(turns)
  const result = end.result
  if (last === null || result?.type !== 'win' || end.lastDiscard?.tile.id !== last.tile.id) return null
  const { view } = last.decision
  const options = discardableKinds(last)
  for (const win of result.wins) {
    if (win.from !== view.seat || view.riichi[win.seat] === 'none') continue
    const pond = new Set(view.ponds[win.seat].map((entry) => entry.tile.kind))
    const safe = [...options].filter((kind) => pond.has(kind)).sort((a, b) => a - b)
    if (safe.length > 0) return { type: 'dealInWithGenbutsu', turn: last.number, tile: last.tile.kind, riichiSeat: win.seat, safe }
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
