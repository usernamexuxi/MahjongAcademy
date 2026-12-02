import { isHonor, suitOf } from '../tiles/tile'
import { distinctKinds } from './blocks'
import type { WinContext } from './context'
import type { YakuDef } from './types'

/** 수패가 정확히 한 무늬인가, 자패가 있는가. */
function flushProfile(ctx: WinContext): { singleSuit: boolean; hasHonor: boolean } {
  const kinds = distinctKinds(ctx)
  const suits = new Set(kinds.filter((kind) => !isHonor(kind)).map(suitOf))
  return { singleSuit: suits.size === 1, hasHonor: kinds.some(isHonor) }
}

export const FLUSH_YAKU: readonly YakuDef[] = [
  {
    id: 'honitsu',
    han: 3,
    openHan: 2,
    detect: (ctx) => {
      const { singleSuit, hasHonor } = flushProfile(ctx)
      return singleSuit && hasHonor
    },
  },
  {
    id: 'chinitsu',
    han: 6,
    openHan: 5,
    detect: (ctx) => {
      const { singleSuit, hasHonor } = flushProfile(ctx)
      return singleSuit && !hasHonor
    },
  },
]
