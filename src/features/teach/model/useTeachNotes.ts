import { useState } from 'react'
import type { PlayerView } from '../../../engine/game/view'
import type { RuleSet } from '../../../engine/rules/ruleset'
import { buttonNotes } from './buttonNotes'
import { stickyNotes } from './stickyNotes'
import type { TeachNote } from './types'

/** 막힌 이유를 가장 위에, 버튼 설명을 그다음, 텐파이·도라 같은 배경 설명을 아래에 둔다. */
const PRIORITY: Record<TeachNote['type'], number> = {
  noYaku: 0,
  furiten: 1,
  called: 2,
  chiOnlyFromKami: 3,
  option: 4,
  callBreaksMenzen: 5,
  callLosesYaku: 6,
  riichi: 7,
  tenpai: 8,
  dora: 9,
}

export function orderNotes(notes: readonly TeachNote[]): TeachNote[] {
  return [...notes].sort((a, b) => PRIORITY[a.type] - PRIORITY[b.type])
}

interface Tracked {
  view: PlayerView
  sticky: TeachNote[]
}

/**
 * 초보 단계 대국의 설명 목록. 일어난 일에 붙는 설명은 앞 뷰와 비교해 갈아 끼우고(stickyNotes),
 * 버튼 설명은 지금 뷰에서 바로 만든다. 꺼져 있으면 아무것도 계산하지 않는다.
 */
export function useTeachNotes(view: PlayerView, rules: RuleSet, enabled: boolean): TeachNote[] {
  const [tracked, setTracked] = useState<Tracked>(() => ({
    view,
    sticky: enabled ? (stickyNotes({ prev: null, view, rules, current: [] }) ?? []) : [],
  }))
  // 뷰가 바뀐 렌더에서 바로 이전 뷰와 비교한다(렌더 중 상태 조정). effect 로 하면 한 박자 늦게 그려진다.
  if (enabled && tracked.view !== view) {
    const next = stickyNotes({ prev: tracked.view, view, rules, current: tracked.sticky })
    setTracked({ view, sticky: next ?? tracked.sticky })
  }
  if (!enabled) return []
  return orderNotes([...tracked.sticky, ...buttonNotes(view, rules)])
}
