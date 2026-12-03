import type { RoundAction } from '../engine/game/types'
import type { PlayerView } from '../engine/game/view'
import { decideNormal } from './normal'
import { decideHuman, type Personality } from './personality'
import { decideStrong } from './strong'
import { decideStrongest } from './strongest'
import { decideWeak } from './weak'

/** 상대 한 자리의 AI. 사람다운 AI 는 자리마다 성격이 따로 있다. */
export type AiPlayer = { level: 'weak' | 'normal' | 'strong' | 'strongest' } | { level: 'human'; personality: Personality }

export type AiLevel = AiPlayer['level']

const FIXED: Record<Exclude<AiLevel, 'human'>, (view: PlayerView, rng: () => number) => RoundAction> = {
  weak: decideWeak,
  normal: decideNormal,
  strong: decideStrong,
  strongest: decideStrongest,
}

/** 그 자리 AI 의 행동. 언제나 view.legal 의 원소를 돌려준다. */
export function decideFor(player: AiPlayer, view: PlayerView, rng: () => number): RoundAction {
  return player.level === 'human' ? decideHuman(view, rng, player.personality) : FIXED[player.level](view, rng)
}
