import type { MatchState } from '../../../engine/game/match'
import type { PlayerView } from '../../../engine/game/view'
import type { RuleSet } from '../../../engine/rules/ruleset'
import type { MatchOptions } from '../../home'
import { useHint, useTeachNotes, type HintState, type TeachState } from '../../teach'

interface TableTeachInput {
  match: MatchState
  view: PlayerView
  options: MatchOptions
  rules: RuleSet
}

/**
 * 판 위의 설명(1·2단계)과 힌트(3단계). 국이 끝나면 둘 다 끈다 — 결과 창이 열린 뒤에도
 * 지난 차례의 설명(「역이 없어서 론할 수 없어요」 등)이 남으면 창의 풀이와 어긋나 헷갈린다.
 */
export function useTableTeach({ match, view, options, rules }: TableTeachInput): { teach: TeachState; hint: HintState } {
  const playing = match.round.phase !== 'ended'
  const teach = useTeachNotes(view, rules, options.teach && playing)
  // 설명 켬(1·2단계)이면 추천이 늘 보이므로 힌트를 따로 두지 않는다.
  const hint = useHint(view, options.hints && !options.teach && playing)
  return { teach, hint }
}
