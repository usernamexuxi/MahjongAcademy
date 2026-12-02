import { describe, expect, test } from 'vitest'
import type { AbortiveReason, RoundState, WinRecord } from '../../../src/engine/game/types'
import type { ScoreResult } from '../../../src/engine/scoring/evaluate'
import { parseTiles } from '../../../src/engine/tiles/notation'
import { drawTitle } from '../../../src/features/result/model/drawTitle'
import { revealedHand, winningHand } from '../../../src/features/result/model/revealedHand'
import { ITTSU_WAIT_14P, NOTEN_B, NOTEN_C, NOTEN_D, startRound } from '../../engine/game/roundHelpers'

describe('drawTitle — 유국 종류', () => {
  const cases: [AbortiveReason, string][] = [
    ['kyuushu', '구종구패(九種九牌)'],
    ['suufon', '사풍연타(四風連打)'],
    ['suukan', '사깡유국(四槓散了)'],
    ['suucha', '사가리치(四家立直)'],
    ['tripleRon', '삼가화(三家和)'],
  ]

  test.each(cases)('도중유국 %s 는 %s', (reason, label) => {
    expect(drawTitle({ type: 'abortive', reason, deltas: { 0: 0, 1: 0, 2: 0, 3: 0 } })).toBe(label)
  })

  test('황패유국', () => {
    const deltas = { 0: 0, 1: 0, 2: 0, 3: 0 }
    expect(drawTitle({ type: 'exhaustive', tenpai: [], nagashi: [], deltas })).toBe('황패유국(荒牌流局)')
  })
})

const DUMMY_SCORE: ScoreResult = {
  yaku: [{ id: 'ittsu', han: 2 }],
  dora: 0,
  uraDora: 0,
  redDora: 0,
  han: 2,
  fu: 30,
  fuItems: [{ label: 'base', fu: 20 }],
  limit: null,
  yakumanCount: 0,
  base: 480,
}

function start(): RoundState {
  return startRound({ hands: { 0: ITTSU_WAIT_14P, 1: NOTEN_B, 2: NOTEN_C, 3: NOTEN_D }, draws: '1p' })
}

function winBy(from: WinRecord['from']): WinRecord {
  return { seat: 0, from, score: DUMMY_SCORE, uraIndicators: [], liable: null }
}

describe('winningHand — 화료 손패와 화료패', () => {
  test('쯔모는 마지막에 쯔모한 패(손패 끝)를 화료패로 따로 뗀다', () => {
    const round = start()
    const drawn = round.drawn
    if (drawn === null) throw new Error('친이 쯔모하지 않았습니다')
    // 국이 끝나면 엔진이 drawn 을 비우므로 끝난 상태와 같게 만든다.
    const ended: RoundState = { ...round, phase: 'ended', drawn: null }
    const shown = winningHand(ended, winBy(null))
    expect(shown.winTile.id).toBe(drawn.id)
    expect(shown.closed).toHaveLength(13)
    expect(shown.closed.some((tile) => tile.id === drawn.id)).toBe(false)
  })

  test('론은 마지막 타패를 화료패로 쓰고 손패 13장은 정렬해 보여 준다', () => {
    const round = start()
    const ronTile = parseTiles('4p')[0]
    if (ronTile === undefined) throw new Error('패 표기 오류')
    const hand = round.players[0].hand.filter((tile) => tile.id !== round.drawn?.id)
    const ended: RoundState = {
      ...round,
      phase: 'ended',
      drawn: null,
      players: { ...round.players, 0: { ...round.players[0], hand: [...hand].reverse() } },
      lastDiscard: { seat: 2, tile: ronTile, riichi: 'none' },
    }
    const shown = winningHand(ended, winBy(2))
    expect(shown.winTile).toBe(ronTile)
    expect(shown.closed.map((tile) => tile.kind)).toEqual([...hand].map((tile) => tile.kind).sort((a, b) => a - b))
  })

  test('창깡은 깡하려던 패가 화료패다', () => {
    const round = start()
    const kanTile = parseTiles('1p')[0]
    if (kanTile === undefined) throw new Error('패 표기 오류')
    const ended: RoundState = {
      ...round,
      phase: 'ended',
      drawn: null,
      kanClaim: { seat: 3, tile: kanTile, type: 'kakan' },
      lastDiscard: { seat: 2, tile: parseTiles('9s')[0] ?? kanTile, riichi: 'none' },
    }
    expect(winningHand(ended, winBy(3)).winTile).toBe(kanTile)
  })
})

describe('revealedHand — 텐파이 공개', () => {
  test('손패를 정렬하고 울음을 함께 준다', () => {
    const round = start()
    const shown = revealedHand(round, 1)
    const kinds = shown.closed.map((tile) => tile.kind)
    expect(kinds).toEqual([...kinds].sort((a, b) => a - b))
    expect(shown.melds).toBe(round.players[1].melds)
  })
})
