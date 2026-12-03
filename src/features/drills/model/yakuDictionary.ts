import { YAKU_REGISTRY } from '../../../engine/yaku/registry'
import type { YakuDef, YakuId } from '../../../engine/yaku/types'
import { ko } from '../../../shared/i18n/ko'

export interface YakuEntry {
  id: YakuId
  hanLabel: string
}

export interface YakuGroup {
  key: string
  title: string
  entries: YakuEntry[]
}

function hanLabel(def: YakuDef): string {
  const text = ko.drills.yaku
  const closed = def.yakuman !== undefined ? ko.result.yakuman : text.closedHan(def.han)
  if (def.openHan === null) return `${closed} · ${text.closedOnly}`
  if (def.yakuman !== undefined) return closed
  return `${closed} · ${text.openHan(def.openHan)}`
}

/**
 * 엔진 역 목록 전부를 멘젠 판수별로 묶는다(역만은 맨 끝). 엔진에 역이 늘면 사전도 따라 는다.
 * 묶음 안의 차례는 엔진 목록 차례 그대로다.
 */
export function yakuGroups(): YakuGroup[] {
  const byKey = new Map<number, YakuEntry[]>()
  for (const def of YAKU_REGISTRY) {
    // 역만은 판수 대신 무한대 자리로 보내 정렬하면 맨 끝에 온다.
    const key = def.yakuman !== undefined ? Infinity : def.han
    byKey.set(key, [...(byKey.get(key) ?? []), { id: def.id, hanLabel: hanLabel(def) }])
  }
  return [...byKey.entries()]
    .sort(([a], [b]) => a - b)
    .map(([key, entries]) => ({
      key: String(key),
      title: key === Infinity ? ko.drills.yaku.yakumanGroup : ko.drills.yaku.hanGroup(key),
      entries,
    }))
}
