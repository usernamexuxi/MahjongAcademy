import type { YakuDef } from './types'

export const SITUATIONAL_YAKU: readonly YakuDef[] = [
  { id: 'haitei', han: 1, openHan: 1, detect: (ctx) => ctx.haitei && ctx.isTsumo },
  { id: 'houtei', han: 1, openHan: 1, detect: (ctx) => ctx.houtei && !ctx.isTsumo },
  { id: 'rinshan', han: 1, openHan: 1, detect: (ctx) => ctx.rinshan && ctx.isTsumo },
  { id: 'chankan', han: 1, openHan: 1, detect: (ctx) => ctx.chankan && !ctx.isTsumo },
]
