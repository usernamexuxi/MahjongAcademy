import type { TileKind } from '../tiles/tile'
import { tripletKinds, type WinContext } from './context'
import type { YakuDef, YakuId } from './types'

const HAKU: TileKind = 31
const HATSU: TileKind = 32
const CHUN: TileKind = 33

function hasTriplet(ctx: WinContext, kind: TileKind): boolean {
  return tripletKinds(ctx).includes(kind)
}

function dragonYaku(id: YakuId, kind: TileKind): YakuDef {
  return { id, han: 1, openHan: 1, detect: (ctx) => hasTriplet(ctx, kind) }
}

// 자풍과 장풍이 같은 패여도 두 역이 각각 성립해 합계 2판이 된다.
export const YAKUHAI: readonly YakuDef[] = [
  { id: 'yakuhaiSeat', han: 1, openHan: 1, detect: (ctx) => hasTriplet(ctx, ctx.seatWind) },
  { id: 'yakuhaiRound', han: 1, openHan: 1, detect: (ctx) => hasTriplet(ctx, ctx.roundWind) },
  dragonYaku('haku', HAKU),
  dragonYaku('hatsu', HATSU),
  dragonYaku('chun', CHUN),
]
