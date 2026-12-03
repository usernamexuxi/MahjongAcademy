import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, test } from 'vitest'
import { startMatch, type MatchState } from '../../../src/engine/game/match'
import type { RoundState } from '../../../src/engine/game/types'
import { toPlayerView } from '../../../src/engine/game/view'
import type { MatchOptions } from '../../../src/features/home'
import { useTableTeach } from '../../../src/features/table/model/useTableTeach'
import { TeachPanel } from '../../../src/features/teach'
import { ko } from '../../../src/shared/i18n/ko'
import { act, ITTSU_WAIT_14P, NO_RED_RULES, NOTEN_B, NOTEN_C, NOTEN_D, startRound } from '../../engine/game/roundHelpers'

const TEACH: MatchOptions = { length: 'single', redFives: 0, kuitan: true, aiLevel: 'weak', teach: true, hints: false, showDanger: false, timeLimit: 0, seed: 1 }

function matchWith(round: RoundState): MatchState {
  return { ...startMatch({ ...NO_RED_RULES, length: 'single' }, 1), dealer: round.dealer, round }
}

/** TableScreen 과 같은 훅으로 설명 칸을 그린다. */
function Panels({ match }: { match: MatchState }) {
  const view = toPlayerView(match.round, 0)
  const { teach, hint } = useTableTeach({ match, view, options: TEACH, rules: NO_RED_RULES })
  return (
    <>
      <TeachPanel notes={teach.notes} />
      <TeachPanel notes={hint.notes} heading={ko.hint.heading} />
    </>
  )
}

const START = startRound({ hands: { 0: ITTSU_WAIT_14P, 1: NOTEN_B, 2: NOTEN_C, 3: NOTEN_D }, draws: '1p', rules: NO_RED_RULES })
const ENDED = act(START, { seat: 0, type: 'tsumo' })

describe('설명 칸과 국 결과 창', () => {
  test('국이 진행 중이면 설명 칸이 있다', () => {
    expect(renderToStaticMarkup(<Panels match={matchWith(START)} />)).toContain('data-testid="teach-panel"')
  })

  test('국이 끝나 결과 창이 열리면 설명 칸을 그리지 않는다(지난 설명이 창 위에 남지 않게)', () => {
    expect(ENDED.phase).toBe('ended')
    expect(renderToStaticMarkup(<Panels match={matchWith(ENDED)} />)).not.toContain('data-testid="teach-panel"')
  })
})
