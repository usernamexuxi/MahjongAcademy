import { useState } from 'react'
import type { finalStandings } from '../engine/game/match'
import type { MatchOptions } from '../features/home'
import type { TutorialLevel } from '../features/tutorial'

export type Route =
  | { name: 'levels' }
  | { name: 'tutorial'; level: TutorialLevel }
  | { name: 'drills' }
  | { name: 'freeMatch' }
  | { name: 'table'; options: MatchOptions }
  | { name: 'matchEnd'; standings: ReturnType<typeof finalStandings> }

/** 화면 몇 개를 오가는 것뿐이라 주소·뒤로 가기 없이 상태 하나로 둔다. 새로 고치면 단계 선택으로 돌아간다. */
export function useRouter(): { route: Route; go(route: Route): void } {
  const [route, setRoute] = useState<Route>({ name: 'levels' })
  return { route, go: setRoute }
}
