import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, test } from 'vitest'
import { startMatch } from '../../../src/engine/game/match'
import { toPlayerView } from '../../../src/engine/game/view'
import { doraOf } from '../../../src/engine/tiles/tile'
import type { MatchOptions } from '../../../src/features/home'
import { toRuleSet } from '../../../src/features/home'
import { TableScreen } from '../../../src/features/table'
import { actionChoices } from '../../../src/features/table/model/actionChoices'
import { ko } from '../../../src/shared/i18n/ko'
import { STANDARD_RULES } from '../../../src/engine/rules/ruleset'
import { seatPersonalities } from '../../../src/ai/personality'
import { act, discardKind, NO_RED_RULES, startRound } from '../../engine/game/roundHelpers'
import type { Seat } from '../../../src/engine/game/types'

const OPTIONS: MatchOptions = { length: 'east', redFives: 3, kuitan: true, aiLevel: 'normal', teach: false, hints: false, showDanger: false, timeLimit: 0, seed: 12345 }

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

  test('도라 표시패 옆에 실제 도라 패 이름을 적는다', () => {
    const dora = toPlayerView(match.round, 0).doraIndicators.map(doraOf)
    expect(dora.length).toBeGreaterThan(0)
    expect(html).toContain(ko.table.doraIs(dora.map((kind) => ko.tile(kind)).join('·')))
  })

  test('상대 손패는 뒷면으로만 그린다', () => {
    const hidden = ([1, 2, 3] as const).reduce((sum, seat) => sum + match.round.players[seat].hand.length, 0)
    expect(count(html, `aria-label="${ko.tileBack}"`)).toBe(hidden)
  })
})

describe('TableScreen 상대 성격', () => {
  const render = (options: MatchOptions) => renderToStaticMarkup(<TableScreen options={options} onMatchEnd={() => undefined} />)
  const names = Object.values(ko.personality.names)

  test('사람다운 AI 대국이면 상대 세 자리 옆에 시드로 정한 성격을 적는다', () => {
    const html = render({ ...OPTIONS, aiLevel: 'human' })
    const seats = seatPersonalities(OPTIONS.seed)
    for (const seat of [1, 2, 3] as const) expect(html).toContain(ko.personality.label(ko.personality.names[seats[seat]]))
    expect(html).not.toContain(ko.personality.label(ko.personality.names[seats[0]]))
  })

  test('다른 AI 대국에는 성격을 적지 않는다', () => {
    const html = render(OPTIONS)
    for (const name of names) expect(html).not.toContain(ko.personality.label(name))
  })
})

describe('TableScreen 설명 칸', () => {
  test('설명 켜기(teach)면 첫 화면에 설명 칸과 도라 설명이 있고, 끄면 없다', () => {
    const on = renderToStaticMarkup(<TableScreen options={{ ...OPTIONS, teach: true }} onMatchEnd={() => undefined} />)
    expect(on).toContain('data-testid="teach-panel"')
    expect(on).toContain(ko.teach.dora)
    const off = renderToStaticMarkup(<TableScreen options={OPTIONS} onMatchEnd={() => undefined} />)
    expect(off).not.toContain('data-testid="teach-panel"')
  })
})

describe('TableScreen 힌트 버튼', () => {
  const render = (options: MatchOptions) => renderToStaticMarkup(<TableScreen options={options} onMatchEnd={() => undefined} />)
  const hintButton = `>${ko.hint.button}</button>`
  // 이 시드는 내가 친이라 첫 화면이 내 버릴 차례다.
  const MY_TURN: MatchOptions = { ...OPTIONS, seed: 7 }

  test('힌트 켬·설명 끔이면 내 첫 버릴 차례에 힌트 버튼이 있고, 누르기 전엔 추천 칸이 없다', () => {
    const html = render({ ...MY_TURN, hints: true })
    expect(count(html, hintButton)).toBe(1)
    expect(html).not.toContain('data-testid="teach-panel"')
  })

  test('내 차례가 아니면(첫 화면이 다른 자리 친) 버튼이 없다', () => {
    expect(render({ ...OPTIONS, hints: true })).not.toContain(hintButton)
  })

  test('힌트 끔이면 버튼이 없다', () => {
    expect(render(MY_TURN)).not.toContain(hintButton)
  })

  test('설명 켬(1·2단계)이면 추천이 늘 보이므로 힌트 버튼을 따로 두지 않는다', () => {
    expect(render({ ...MY_TURN, hints: true, teach: true })).not.toContain(hintButton)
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

  test('빨간 5를 쓰느냐로 퐁이 둘이면 빨강 포함 쪽에만 표시를 붙인다', () => {
    const hands: Record<Seat, string> = { ...CALL_HANDS, 0: '5m379m147p147s123z', 1: '289m258p258s5677z', 2: '055m369p369s1145z' }
    const state = discardKind(startRound({ hands, draws: '9s', rules: STANDARD_RULES }), '5m')
    const labels = actionChoices(toPlayerView(state, 2)).map((choice) => choice.label)
    expect(labels).toEqual([ko.action.pon, `${ko.action.pon} ${ko.action.withRedFive}`, ko.action.kan, ko.action.pass])
  })

  test('빨간 5를 쓰는 치와 일반 치도 문구로 가린다', () => {
    const hands: Record<Seat, string> = {
      0: '379m147p147s1234z',
      1: '405m258p258s6777z',
      2: '268m369p369s1155z',
      3: '178m269p369s3456z',
    }
    const state = discardKind(startRound({ hands, draws: '9s', rules: STANDARD_RULES }), '3m')
    const labels = actionChoices(toPlayerView(state, 1)).map((choice) => choice.label)
    const chi = `${ko.action.chi} ${ko.tile(3)} ${ko.tile(4)}`
    expect(labels).toEqual([chi, `${chi} ${ko.action.withRedFive}`, ko.action.pass])
  })

  test('버리기는 버튼이 아니라 손패로 고른다', () => {
    const start = startRound({ hands: CALL_HANDS, draws: '9s', rules: NO_RED_RULES })
    expect(actionChoices(toPlayerView(start, 0))).toEqual([])
    const passed = act(afterDiscard, { seat: 1, type: 'pass' })
    expect(actionChoices(toPlayerView(passed, 1))).toEqual([])
  })
})
