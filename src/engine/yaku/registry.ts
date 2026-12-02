import { COMMON_YAKU } from './common'
import { isMenzen, type WinContext } from './context'
import { FLUSH_YAKU } from './flush'
import { SET_YAKU } from './sets'
import { SITUATIONAL_YAKU } from './situational'
import { TERMINAL_YAKU } from './terminals'
import type { DetectedYaku, YakuDef, YakuId } from './types'
import { YAKUHAI } from './yakuhai'
import { YAKUMAN_YAKU } from './yakuman'

export const YAKU_REGISTRY: readonly YakuDef[] = [
  ...COMMON_YAKU,
  ...YAKUHAI,
  ...SITUATIONAL_YAKU,
  ...SET_YAKU,
  ...FLUSH_YAKU,
  ...TERMINAL_YAKU,
  ...YAKUMAN_YAKU,
]

/** 키 역이 성립하면 값에 적힌 역은 함께 세지 않는다. */
const SUPERSEDES: Partial<Record<YakuId, readonly YakuId[]>> = {
  chinitsu: ['honitsu'],
  junchan: ['chanta'],
  ryanpeikou: ['iipeikou'],
  honroutou: ['chanta'],
}

function detectOne(def: YakuDef, ctx: WinContext, menzen: boolean): DetectedYaku | null {
  const han = menzen ? def.han : def.openHan
  if (han === null) return null
  const hit = def.detect(ctx)
  const count = typeof hit === 'number' ? hit : hit ? 1 : 0
  if (count === 0) return null
  return { id: def.id, han: han * count, yakuman: def.yakuman ?? 0 }
}

function dropSuperseded(found: DetectedYaku[]): DetectedYaku[] {
  const hidden = new Set<YakuId>()
  for (const yaku of found) {
    for (const loser of SUPERSEDES[yaku.id] ?? []) hidden.add(loser)
  }
  return found.filter((yaku) => !hidden.has(yaku.id))
}

/** 성립한 역 목록. 역만이 하나라도 있으면 역만만 돌려준다. */
export function detectYaku(ctx: WinContext, registry: readonly YakuDef[] = YAKU_REGISTRY): DetectedYaku[] {
  const menzen = isMenzen(ctx)
  const found: DetectedYaku[] = []
  for (const def of registry) {
    const yaku = detectOne(def, ctx, menzen)
    if (yaku !== null) found.push(yaku)
  }
  const yakumanOnly = found.filter((yaku) => yaku.yakuman > 0)
  return dropSuperseded(yakumanOnly.length > 0 ? yakumanOnly : found)
}
