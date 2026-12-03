import { chooseAgariyame, nextRound, previewNextRound, type MatchState } from '../../../engine/game/match'
import type { Seat } from '../../../engine/game/types'
import type { RoundEndStep } from '../../result'

export const HUMAN_SEAT: Seat = 0

/** AI 친이 화료중지를 고를 수 있으면 언제나 끝낸다. 1위를 지키는 편이 이득이라 실전에서도 대개 그렇게 한다. */
export function advanceMatch(match: MatchState): MatchState {
  const next = nextRound(match)
  return next.awaitingAgariyame && next.dealer !== HUMAN_SEAT ? chooseAgariyame(next, true) : next
}

/**
 * 국 결과 창이 처음부터 보여 줄 버튼. 다음 국을 먼저 눌러야 대국이 끝났음을 알게 하지 않으려고
 * 결과를 반영하기 전에 미리 본다. AI 친의 화료중지는 advanceMatch 와 같은 규칙으로 끝으로 본다.
 */
export function roundEndStep(match: MatchState): RoundEndStep {
  if (match.finished) return 'finished'
  if (match.awaitingAgariyame) return 'agariyame'
  const preview = previewNextRound(match)
  if (preview.finished) return 'finished'
  if (preview.awaitingAgariyame) return match.dealer === HUMAN_SEAT ? 'agariyame' : 'finished'
  return 'nextRound'
}

export type RoundEndLayer = 'none' | 'result' | 'review'

/** 국이 끝난 뒤 판 위에 띄울 것. 복기를 여는 동안 결과 창을 함께 그리면 결과 창이 복기를 덮어 조작할 수 없다. */
export function roundEndLayer(match: MatchState, reviewing: boolean): RoundEndLayer {
  if (match.round.phase !== 'ended') return 'none'
  return reviewing ? 'review' : 'result'
}

/** 끝내기·계속. 결과 창은 국을 넘기기 전에 묻으므로 아직 넘기지 않았으면 넘긴 뒤 고른다. */
export function stopOrContinue(match: MatchState, end: boolean): MatchState {
  return chooseAgariyame(match.awaitingAgariyame ? match : nextRound(match), end)
}

/** 최종 결과를 낼 대국. 마지막 국을 아직 넘기지 않았으면 넘긴다. 그래도 끝나지 않으면 던진다. */
export function finishedMatch(match: MatchState): MatchState {
  const finished = match.finished ? match : advanceMatch(match)
  if (!finished.finished) throw new Error('끝나지 않은 대국의 최종 결과를 낼 수 없습니다')
  return finished
}
