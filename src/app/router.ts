import { useState } from 'react'
import type { finalStandings } from '../engine/game/match'
import type { MatchOptions } from '../features/home'

export type Route =
  | { name: 'home' }
  | { name: 'table'; options: MatchOptions }
  | { name: 'matchEnd'; standings: ReturnType<typeof finalStandings> }

/** 화면 셋을 오가는 것뿐이라 주소·뒤로 가기 없이 상태 하나로 둔다. 대국 중 새로 고치면 홈으로 돌아간다. */
export function useRouter(): { route: Route; go(route: Route): void } {
  const [route, setRoute] = useState<Route>({ name: 'home' })
  return { route, go: setRoute }
}
