import { useEffect, useState } from 'react'
import type { Seat } from '../../../engine/game/types'
import type { PlayerView } from '../../../engine/game/view'
import { newCallEvents, type CallEvent } from '../../../shared/lib/callEvents'
import { ko } from '../../../shared/i18n/ko'

/** 말풍선이 떠 있는 시간. AI 다음 행동(0.3~0.7초)보다 길어야 읽을 수 있다. */
const BUBBLE_MS = 1800

export function callBubbleLabel(event: CallEvent): string {
  switch (event.type) {
    case 'chi':
    case 'pon':
    case 'riichi':
      return ko.table.callBubble[event.type]
    default:
      return ko.table.callBubble.kan
  }
}

export interface CallBubble {
  seat: Seat
  label: string
}

interface Tracked {
  view: PlayerView
  bubbles: CallBubble[]
}

/**
 * 누가 울거나 리치하면 그 자리 곁에 잠깐 말풍선을 띄운다. 초보는 흐려진 버림패·작은 울음만으로는
 * AI 의 울음을 놓치기 때문에 설명 켜기와 상관없이 늘 띄운다. 같은 자리의 새 선언은 앞의 것을 갈아 끼운다.
 */
export function useCallBubbles(view: PlayerView): CallBubble[] {
  const [tracked, setTracked] = useState<Tracked>({ view, bubbles: [] })
  // 뷰가 바뀐 렌더에서 바로 앞 뷰와 비교한다(렌더 중 상태 조정). effect 로 하면 한 박자 늦게 뜬다.
  if (tracked.view !== view) {
    const fresh = newCallEvents(tracked.view, view).map((event) => ({ seat: event.seat, label: callBubbleLabel(event) }))
    const kept = tracked.bubbles.filter((bubble) => !fresh.some((next) => next.seat === bubble.seat))
    setTracked({ view, bubbles: fresh.length > 0 ? [...kept, ...fresh] : tracked.bubbles })
  }
  const { bubbles } = tracked
  useEffect(() => {
    if (bubbles.length === 0) return
    const timer = setTimeout(() => setTracked((current) => ({ ...current, bubbles: [] })), BUBBLE_MS)
    return () => clearTimeout(timer)
  }, [bubbles])
  return bubbles
}
