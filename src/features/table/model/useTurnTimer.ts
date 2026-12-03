import { useEffect, useRef, useState } from 'react'
import type { RoundAction } from '../../../engine/game/types'
import type { PlayerView } from '../../../engine/game/view'
import { decisionKey, NO_TIME_LIMIT, secondsLeft, timeoutAction } from './turnTimer'

const TICK_MS = 250

/**
 * 내 선언·타패에 시간 제한을 건다. 시간이 다 되면 timeoutAction 을 대신 한다.
 * 남은 초를 돌려주고, 시간 잴 차례가 아니거나 제한이 없으면 null.
 */
export function useTurnTimer(view: PlayerView, act: (action: RoundAction) => void, limitSeconds: number): number | null {
  const key = limitSeconds === NO_TIME_LIMIT ? null : decisionKey(view)
  const [tick, setTick] = useState<{ key: string; seconds: number } | null>(null)
  // 시계는 차례가 바뀔 때만 다시 건다. 그 사이 새로 만든 뷰·act 는 시간이 다 된 순간의 것을 쓴다.
  const latest = useRef({ view, act })
  useEffect(() => {
    latest.current = { view, act }
  })

  useEffect(() => {
    if (key === null) return
    const startedAt = Date.now()
    const timer = setInterval(() => {
      const seconds = secondsLeft(startedAt, Date.now(), limitSeconds)
      setTick({ key, seconds })
      if (seconds > 0) return
      clearInterval(timer)
      const action = timeoutAction(latest.current.view)
      if (action !== null) latest.current.act(action)
    }, TICK_MS)
    return () => clearInterval(timer)
  }, [key, limitSeconds])

  if (key === null) return null
  return tick !== null && tick.key === key ? tick.seconds : limitSeconds
}
