import { describe, expect, it } from 'vitest'
import type { Meld } from '../../../src/engine/game/types'
import { STANDARD_RULES } from '../../../src/engine/rules/ruleset'
import { evaluateWin, type WinInput } from '../../../src/engine/scoring/evaluate'
import { parseKinds, parseTiles } from '../../../src/engine/tiles/notation'
import type { Tile } from '../../../src/engine/tiles/tile'

const EAST = 27
const SOUTH = 28

type Situation = WinInput['situation']

const BASE_SITUATION: Situation = {
  isTsumo: false,
  seatWind: SOUTH,
  roundWind: EAST,
  riichi: 'none',
  ippatsu: false,
  haitei: false,
  houtei: false,
  rinshan: false,
  chankan: false,
  firstTurnTsumo: false,
  isDealer: false,
}

interface InputSpec {
  closed: string
  win: string
  melds?: Meld[]
  dora?: string
  ura?: string
  situation?: Partial<Situation>
}

function winTileOf(closedTiles: Tile[], win: string): Tile {
  const kind = parseKinds(win)[0]
  const tile = closedTiles.find((candidate) => candidate.kind === kind)
  if (tile === undefined) throw new Error(`화료패가 손에 없습니다: ${win}`)
  return tile
}

function input(spec: InputSpec): WinInput {
  const closedTiles = parseTiles(spec.closed)
  return {
    closedTiles,
    melds: spec.melds ?? [],
    winTile: winTileOf(closedTiles, spec.win),
    doraIndicators: spec.dora === undefined ? [] : parseKinds(spec.dora),
    uraIndicators: spec.ura === undefined ? [] : parseKinds(spec.ura),
    situation: { ...BASE_SITUATION, ...spec.situation },
    rules: STANDARD_RULES,
  }
}

function chi(tiles: string): Meld {
  return { type: 'chi', tiles: parseTiles(tiles), calledFrom: 3 }
}

function pon(tiles: string): Meld {
  return { type: 'pon', tiles: parseTiles(tiles), calledFrom: 3 }
}

describe('evaluateWin — 최고 해석', () => {
  it('111222333m456p77s 멘젠 3m 쯔모 → 삼암각을 포함한 해석 (20+2+8+4+4 = 38 → 40부)', () => {
    const result = evaluateWin(input({ closed: '111222333m456p77s', win: '3m', situation: { isTsumo: true } }))
    const ids = result?.yaku.map((yaku) => yaku.id)
    expect(ids).toContain('sanankou')
    expect(ids).toContain('menzenTsumo')
    expect(result?.han).toBe(3)
    expect(result?.fu).toBe(40)
    expect(result?.base).toBe(1280)
  })

  it('치또이로도 량페코로도 읽히면 점수가 큰 량페코를 고른다', () => {
    const result = evaluateWin(input({ closed: '223344m556677p99s', win: '2m', situation: { riichi: 'riichi' } }))
    expect(result?.yaku.map((yaku) => yaku.id)).toContain('ryanpeikou')
  })

  it('핑후 쯔모는 2판 20부', () => {
    const result = evaluateWin(input({ closed: '123m456m456p678s99s', win: '4m', situation: { isTsumo: true } }))
    expect(result?.yaku.map((yaku) => yaku.id).sort()).toEqual(['menzenTsumo', 'pinfu'])
    expect(result?.fu).toBe(20)
    expect(result?.base).toBe(320)
  })
})

describe('evaluateWin — 연풍패 머리', () => {
  it('동장 동가(친)의 동 머리 멘젠 리치 론 → 20+10+4 = 34 → 40부, 1판 40부', () => {
    const result = evaluateWin(
      input({
        closed: '234m456p678s345s11z',
        win: '3s',
        situation: { riichi: 'riichi', seatWind: EAST, roundWind: EAST, isDealer: true },
      }),
    )
    expect(result?.han).toBe(1)
    expect(result?.fu).toBe(40)
    expect(result?.fuItems).toContainEqual({ label: 'pairYakuhai', fu: 4 })
    expect(result?.base).toBe(320)
  })
})

describe('evaluateWin — 역 없음', () => {
  it('역 없는 완성형(도라 3장만) → null', () => {
    const result = evaluateWin(
      input({ closed: '456p789s345s55p', win: '4s', melds: [chi('123m')], dora: '4p' }),
    )
    expect(result).toBeNull()
  })
})

describe('evaluateWin — 도라', () => {
  it('빨간 5 2장 → redDora 2', () => {
    const result = evaluateWin(input({ closed: '340m406p678s345s77s', win: '7s', situation: { riichi: 'riichi' } }))
    expect(result?.redDora).toBe(2)
  })

  it('도라 표시패는 울음·깡 패까지 센다', () => {
    const result = evaluateWin(
      input({ closed: '234m456p678s55s', win: '4m', melds: [pon('777z')], dora: '6z' }),
    )
    expect(result?.dora).toBe(3)
    expect(result?.han).toBe(4)
  })

  it('리치가 아니면 뒷도라를 세지 않는다', () => {
    const closed = '234m456p678s55s'
    const melds = [pon('777z')]
    expect(evaluateWin(input({ closed, win: '4m', melds, ura: '4s' }))?.uraDora).toBe(0)
  })

  it('리치면 뒷도라를 센다', () => {
    const result = evaluateWin(input({ closed: '234m456p678s345s55s', win: '3s', ura: '4s', situation: { riichi: 'riichi' } }))
    expect(result?.uraDora).toBe(3)
  })
})

describe('evaluateWin — 점수', () => {
  it('리치 핑후 론 → 2판 30부', () => {
    const result = evaluateWin(input({ closed: '123m456m456p678s99s', win: '4m', situation: { riichi: 'riichi' } }))
    expect(result).toMatchObject({ han: 2, fu: 30, base: 480, limit: null, yakumanCount: 0 })
  })

  it('역만은 도라를 무시하고 역만 수로 계산한다', () => {
    const result = evaluateWin(
      input({ closed: '555666777z111m22p', win: '2p', dora: '5z', situation: { isTsumo: true } }),
    )
    expect(result).toMatchObject({ limit: 'yakuman', yakumanCount: 2, base: 16000, dora: 0 })
  })

  it('국사무쌍 → 역만 1', () => {
    const result = evaluateWin(input({ closed: '19m19p19s12345677z', win: '7z' }))
    expect(result).toMatchObject({ limit: 'yakuman', yakumanCount: 1, base: 8000 })
    expect(result?.yaku.map((yaku) => yaku.id)).toEqual(['kokushi'])
  })

  it('13판 이상은 헤아림 역만', () => {
    const result = evaluateWin(
      input({ closed: '22334455667788m', win: '2m', situation: { riichi: 'riichi', isTsumo: true } }),
    )
    expect(result).toMatchObject({ han: 13, limit: 'yakuman', yakumanCount: 1, base: 8000 })
  })
})
