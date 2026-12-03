import type { AiPlayer } from '../../../ai/client'
import { seatPersonalities, type Personality } from '../../../ai/personality'
import type { Seat } from '../../../engine/game/types'
import type { MatchOptions } from '../../home'

/** 자리마다의 AI. 사람다운 AI 면 대국 시드로 자리마다 다른 성격을 준다. */
export function aiPlayers(options: Pick<MatchOptions, 'aiLevel' | 'seed'>): Record<Seat, AiPlayer> {
  const { aiLevel } = options
  if (aiLevel !== 'human') return { 0: { level: aiLevel }, 1: { level: aiLevel }, 2: { level: aiLevel }, 3: { level: aiLevel } }
  const personalities = seatPersonalities(options.seed)
  const human = (seat: Seat): AiPlayer => ({ level: 'human', personality: personalities[seat] })
  return { 0: human(0), 1: human(1), 2: human(2), 3: human(3) }
}

/** 상대 자리 옆에 적을 성격. 사람다운 AI 가 아니면 null(적지 않는다). */
export function seatPersonalityNames(options: Pick<MatchOptions, 'aiLevel' | 'seed'>): Record<Seat, Personality> | null {
  return options.aiLevel === 'human' ? seatPersonalities(options.seed) : null
}
