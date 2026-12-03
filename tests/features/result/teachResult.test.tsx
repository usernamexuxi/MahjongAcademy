import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, test } from 'vitest'
import { startMatch, type MatchState } from '../../../src/engine/game/match'
import type { RoundState, WinRecord } from '../../../src/engine/game/types'
import { STANDARD_RULES } from '../../../src/engine/rules/ruleset'
import { parseTiles } from '../../../src/engine/tiles/notation'
import { DrawDialog, WinDialog, type RoundEndControls } from '../../../src/features/result'
import { teachDraw } from '../../../src/features/result/model/teachDraw'
import { teachWin } from '../../../src/features/result/model/teachWin'
import { explainWin } from '../../../src/features/result/model/winExplanation'
import { winGroups } from '../../../src/features/result/model/winGroups'
import { ko } from '../../../src/shared/i18n/ko'
import { act, ITTSU_WAIT_14P, NO_RED_RULES, NOTEN_A, NOTEN_B, NOTEN_C, NOTEN_D, playToEnd, startRound } from '../../engine/game/roundHelpers'

const t = ko.teach.result
const CONTROLS: RoundEndControls = {
  step: 'nextRound',
  onProceed: () => undefined,
  onChooseStop: () => undefined,
  onShowStandings: () => undefined,
}

function matchWith(round: RoundState): MatchState {
  return { ...startMatch({ ...NO_RED_RULES, length: 'east' }, 1), dealer: round.dealer, round }
}

/** 자의 리치·탕야오 40부 2판 론 2600점. 뒷도라 표시패는 보았지만 0장. */
const RON_WIN: WinRecord = {
  seat: 1,
  from: 2,
  score: {
    yaku: [
      { id: 'riichi', han: 1 },
      { id: 'tanyao', han: 1 },
    ],
    dora: 0,
    uraDora: 0,
    redDora: 0,
    han: 2,
    fu: 40,
    fuItems: [],
    limit: null,
    yakumanCount: 0,
    base: 640,
  },
  uraIndicators: [0],
  liable: null,
}

describe('teachWin — 쉬운 말 풀이', () => {
  test('론: 누가 누구의 패로 났고 그 사람이 혼자 낸다, 역마다 뜻, 0장 뒷도라 줄은 뺀다', () => {
    const explained = explainWin(RON_WIN, 0, 2600)
    const taught = teachWin(RON_WIN, explained, { dealer: 0, rules: STANDARD_RULES })
    expect(taught.summary).toEqual([t.ronSummary(ko.teach.subjects[1], ko.teach.subjects[2])])
    expect(taught.summary[0]).toMatch(/^하가\(下家\)가 대면\(対面\)이 버린 패로/)
    expect(taught.rows.map((row) => row.meaning)).toEqual([t.yakuMeaning.riichi, t.yakuMeaning.tanyao])
    expect(taught.points).toEqual([t.handValue(explained.parts, 2600)])
  })

  test('본장·공탁을 더 받았으면 얼마인지와 두 말의 뜻을 적는다', () => {
    const explained = explainWin(RON_WIN, 0, 2600 + 300 + 1000)
    const taught = teachWin(RON_WIN, explained, { dealer: 0, rules: STANDARD_RULES })
    expect(taught.points).toEqual([
      t.handValue(explained.parts, 2600),
      t.bonus(1300),
      t.honbaMeaning(STANDARD_RULES.honbaPoints),
      t.sticksMeaning(STANDARD_RULES.riichiStick),
    ])
  })
})

describe('winGroups — 몸통·머리로 나누기', () => {
  test('123m 456m 789m 11p 23p 에 1p 쯔모: 몸통 넷 + 머리, 화료패는 머리 쪽에 든다', () => {
    const tiles = parseTiles(`${ITTSU_WAIT_14P}1p`)
    const winTile = tiles[tiles.length - 1]
    if (winTile === undefined) throw new Error('화료패가 없습니다')
    const groups = winGroups({ closed: tiles.slice(0, -1), melds: [], winTile }, ['ittsu'])
    expect(groups.map((group) => group.role)).toEqual(['set', 'set', 'set', 'set', 'pair'])
    expect(groups.map((group) => group.tiles.map((tile) => tile.kind))).toEqual([
      [0, 1, 2],
      [3, 4, 5],
      [6, 7, 8],
      [9, 10, 11],
      [9, 9],
    ])
    expect(groups[4]?.tiles.some((tile) => tile.id === winTile.id)).toBe(true)
  })
})

describe('결과 창 — 설명 켜기', () => {
  const start = startRound({ hands: { 0: ITTSU_WAIT_14P, 1: NOTEN_B, 2: NOTEN_C, 3: NOTEN_D }, draws: '1p', rules: NO_RED_RULES })
  const won = act(start, { seat: 0, type: 'tsumo' })

  test('화료 창: 맨 위 요약, 몸통·머리 묶음, 역 뜻, 부 계산은 「자세히 보기」 안', () => {
    const html = renderToStaticMarkup(<WinDialog match={matchWith(won)} controls={CONTROLS} teach />)
    expect(html).toContain(t.tsumoSummaryDealer(ko.teach.subjects[0]))
    expect(html).toContain(`>${t.pair}<`)
    expect(html).toContain(`>${t.set}<`)
    expect(html).toContain(t.yakuMeaning.tenhou)
    expect(html).toMatch(new RegExp(`<details[^>]*><summary>${t.details}</summary>`))
  })

  test('설명을 끄면 원래 창 그대로다', () => {
    const html = renderToStaticMarkup(<WinDialog match={matchWith(won)} controls={CONTROLS} />)
    expect(html).not.toContain(t.details)
  })

  test('유국 창: 모두 노텐이면 점수를 주고받지 않는다고 맨 위에 적는다', () => {
    const drawn = playToEnd(startRound({ hands: { 0: NOTEN_A, 1: NOTEN_B, 2: NOTEN_C, 3: NOTEN_D }, rules: NO_RED_RULES }))
    if (drawn.result === null || drawn.result.type === 'win') throw new Error('유국이 아닙니다')
    expect(teachDraw(drawn.result, NO_RED_RULES)).toEqual([t.exhaustive, t.noExchange])
    const html = renderToStaticMarkup(<DrawDialog match={matchWith(drawn)} controls={CONTROLS} teach />)
    expect(html).toContain(t.noExchange)
  })

  test('텐파이가 일부면 텐파이한 사람이 노텐 벌점을 받는다고 적는다', () => {
    const lines = teachDraw({ type: 'exhaustive', tenpai: [0, 2], nagashi: [], deltas: { 0: 1500, 1: -1500, 2: 1500, 3: -1500 } }, NO_RED_RULES)
    expect(lines[1]).toBe(t.notenPays(`${ko.table.seatNames[0]}·${ko.table.seatNames[2]}`, NO_RED_RULES.notenPenalty))
  })
})
