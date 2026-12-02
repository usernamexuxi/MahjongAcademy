import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, test } from 'vitest'
import { startMatch } from '../../../src/engine/game/match'
import { toPlayerView } from '../../../src/engine/game/view'
import type { MatchOptions } from '../../../src/features/home'
import { toRuleSet } from '../../../src/features/home'
import { TableScreen } from '../../../src/features/table'
import { actionChoices } from '../../../src/features/table/model/actionChoices'
import { ko } from '../../../src/shared/i18n/ko'
import { act, discardKind, NO_RED_RULES, startRound } from '../../engine/game/roundHelpers'
import type { Seat } from '../../../src/engine/game/types'

const OPTIONS: MatchOptions = { length: 'east', redFives: 3, kuitan: true, seed: 12345 }

const CALL_HANDS: Record<Seat, string> = {
  0: '379m147p147s1234z',
  1: '3456m258p258s677z',
  2: '338m369p369s1155z',
  3: '1246m269p369s346z',
}

function count(html: string, needle: string): number {
  return html.split(needle).length - 1
}

describe('TableScreen 첫 화면', () => {
  // 서버 렌더는 effect 를 돌리지 않으므로 워커 없이 첫 화면만 본다.
  const html = renderToStaticMarkup(<TableScreen options={OPTIONS} onMatchEnd={() => undefined} />)
  const match = startMatch(toRuleSet(OPTIONS), OPTIONS.seed)

  test('대국 단계와 AI 상태를 속성으로 드러낸다', () => {
    expect(html).toContain('data-phase="awaitDiscard"')
    expect(html).toMatch(/data-ai-status="(idle|thinking)"/)
    expect(html).toContain('data-match="playing"')
  })

  test('내 손패는 장마다 패 이름을 가진 버튼이다', () => {
    const hand = match.round.players[0].hand
    expect(count(html, '<button type="button" class=')).toBeGreaterThanOrEqual(hand.length)
    for (const tile of hand) {
      const name = tile.red ? `${ko.tile(tile.kind)} ${ko.table.red}` : ko.tile(tile.kind)
      expect(html).toContain(`aria-label="${name}"`)
    }
  })

  test('상대 손패는 뒷면으로만 그린다', () => {
    const hidden = ([1, 2, 3] as const).reduce((sum, seat) => sum + match.round.players[seat].hand.length, 0)
    expect(count(html, `aria-label="${ko.tileBack}"`)).toBe(hidden)
  })
})

describe('actionChoices — 버튼 문구', () => {
  const afterDiscard = discardKind(startRound({ hands: CALL_HANDS, draws: '9s', rules: NO_RED_RULES }), '3m')

  test('퐁할 수 있는 자리는 퐁과 넘기기, 넘기기가 마지막이다', () => {
    const labels = actionChoices(toPlayerView(afterDiscard, 2)).map((choice) => choice.label)
    expect(labels).toEqual([ko.action.pon, ko.action.pass])
  })

  test('치할 수 있는 자리는 치와 넘기기', () => {
    const labels = actionChoices(toPlayerView(afterDiscard, 1)).map((choice) => choice.label)
    expect(labels).toEqual([ko.action.chi, ko.action.pass])
  })

  test('버리기는 버튼이 아니라 손패로 고른다', () => {
    const start = startRound({ hands: CALL_HANDS, draws: '9s', rules: NO_RED_RULES })
    expect(actionChoices(toPlayerView(start, 0))).toEqual([])
    const passed = act(afterDiscard, { seat: 1, type: 'pass' })
    expect(actionChoices(toPlayerView(passed, 1))).toEqual([])
  })
})
