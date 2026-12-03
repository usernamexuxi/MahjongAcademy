import { useEffect, useRef, useState } from 'react'
import { createAiClient, type AiClient, type AiPlayer } from '../../../ai/client'
import type { RoundAction, RoundState, Seat } from '../../../engine/game/types'
import { toPlayerView } from '../../../engine/game/view'
import { isListed } from './actionKey'
import { nextDeciders } from './nextDeciders'

export type AiStatus = 'idle' | 'thinking' | 'error'

const MIN_DELAY_MS = 300
const DELAY_SPREAD_MS = 400

/**
 * 사람이 아닌 자리의 결정을 AI 워커에 맡긴다. 결정은 그것을 요청한 국면(from)과 함께 넘겨서,
 * 그 사이 국면이 바뀌었으면(사람이 먼저 응답·StrictMode 재마운트) 받는 쪽이 버릴 수 있게 한다.
 */
export function useAiTurns(
  round: RoundState,
  humanSeat: Seat,
  onDecided: (from: RoundState, action: RoundAction) => void,
  players: Record<Seat, AiPlayer>,
): { aiStatus: AiStatus; retryAi: () => void } {
  const clientRef = useRef<AiClient | null>(null)
  // 실패한 국면을 기억한다. 국면이 바뀌거나 다시 시도하면 오류 상태가 풀린다.
  const [failedRound, setFailedRound] = useState<RoundState | null>(null)
  const aiSeat = nextDeciders(round).find((seat) => seat !== humanSeat)
  const failed = failedRound === round

  useEffect(() => {
    const client = createAiClient()
    clientRef.current = client
    return () => {
      clientRef.current = null
      client.dispose()
    }
  }, [])

  useEffect(() => {
    if (aiSeat === undefined || failed) return
    let cancelled = false
    const fail = (error: unknown) => {
      if (cancelled) return
      console.error(error)
      setFailedRound(round)
    }
    // 사람이 상대의 행동을 눈으로 따라갈 수 있게 일부러 늦춘다. 대국 재현성과 무관한 연출이라 엔진 밖 난수를 쓴다.
    const delay = MIN_DELAY_MS + Math.random() * DELAY_SPREAD_MS
    const timer = setTimeout(() => {
      const client = clientRef.current
      if (client === null) return fail(new Error('AI 워커가 준비되지 않았습니다'))
      const view = toPlayerView(round, aiSeat)
      client
        .decide(view, players[aiSeat])
        .then((action) => {
          if (cancelled) return
          if (!isListed(view.legal, action)) return fail(new Error(`AI 가 합법이 아닌 행동을 골랐습니다: ${JSON.stringify(action)}`))
          onDecided(round, action)
        })
        .catch(fail)
    }, delay)
    return () => {
      cancelled = true
      clearTimeout(timer)
    }
  }, [round, aiSeat, failed, onDecided, players])

  const aiStatus: AiStatus = failed ? 'error' : aiSeat !== undefined ? 'thinking' : 'idle'
  return { aiStatus, retryAi: () => setFailedRound(null) }
}
