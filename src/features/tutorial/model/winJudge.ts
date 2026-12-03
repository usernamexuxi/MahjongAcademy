import type { Meld } from '../../../engine/game/types'
import { FIRST_HONOR } from '../../../engine/hand/counts'
import { STANDARD_RULES } from '../../../engine/rules/ruleset'
import { evaluateWin, type ScoreResult, type WinInput } from '../../../engine/scoring/evaluate'
import { parseTiles } from '../../../engine/tiles/notation'
import type { Tile } from '../../../engine/tiles/tile'
import type { YakuId } from '../../../engine/yaku/types'
import type { BasicYaku, OpenMeld, WinCase } from '../content/types'

export const BASIC_YAKU: readonly BasicYaku[] = ['riichi', 'menzenTsumo', 'tanyao', 'pinfu', 'yakuhai', 'iipeikou']

const BASIC_OF: Partial<Record<YakuId, BasicYaku>> = {
  riichi: 'riichi',
  menzenTsumo: 'menzenTsumo',
  tanyao: 'tanyao',
  pinfu: 'pinfu',
  iipeikou: 'iipeikou',
  haku: 'yakuhai',
  hatsu: 'yakuhai',
  chun: 'yakuhai',
  yakuhaiSeat: 'yakuhai',
  yakuhaiRound: 'yakuhai',
}

const ROUND_WIND = FIRST_HONOR
const SEAT_WIND = FIRST_HONOR + 1
const MELD_SIZE = 3
// 울음을 준 자리는 역 판정에 쓰이지 않는다. 치는 상가에게서만 받으므로 상가 자리로 둔다.
const LEFT_SEAT = 3

/** 장면을 엔진 입력으로 바꾼다. 한 표기로 이어 읽어 같은 패가 다른 id 를 받게 한다. */
function winInputOf(win: WinCase): WinInput {
  const melds = win.melds ?? []
  const all = parseTiles(win.hand + win.winTile + melds.map((meld) => meld.tiles).join(''))
  const closedCount = all.length - melds.length * MELD_SIZE
  const closedTiles = all.slice(0, closedCount)
  const winTile = closedTiles[closedCount - 1]
  if (winTile === undefined) throw new Error(`화료패가 없습니다: ${win.hand}`)
  return {
    closedTiles,
    melds: melds.map((meld, i) => meldOf(meld, all.slice(closedCount + i * MELD_SIZE, closedCount + (i + 1) * MELD_SIZE))),
    winTile,
    doraIndicators: [],
    uraIndicators: [],
    situation: {
      isTsumo: win.tsumo,
      seatWind: SEAT_WIND,
      roundWind: ROUND_WIND,
      riichi: win.riichi ? 'riichi' : 'none',
      ippatsu: false,
      haitei: false,
      houtei: false,
      rinshan: false,
      chankan: false,
      firstTurnTsumo: false,
      isDealer: false,
    },
    rules: STANDARD_RULES,
  }
}

function meldOf(meld: OpenMeld, tiles: Tile[]): Meld {
  return { type: meld.type, tiles, calledFrom: LEFT_SEAT }
}

/** 엔진의 역 판정 결과. 역이 하나도 없으면 null(화료할 수 없다). */
export function evaluateCase(win: WinCase): ScoreResult | null {
  return evaluateWin(winInputOf(win))
}

/** 엔진이 찾은 역을 기본 역 6개로 묶어 정해진 순서로. 역이 없으면 빈 배열. */
export function basicYakuOf(win: WinCase): BasicYaku[] {
  const found = new Set((evaluateCase(win)?.yaku ?? []).flatMap(({ id }) => BASIC_OF[id] ?? []))
  return BASIC_YAKU.filter((yaku) => found.has(yaku))
}

/** 기본 역 6개 밖의 역. 기본 역 레슨 콘텐츠는 이것이 비어 있어야 한다(시험이 확인). */
export function otherYakuOf(win: WinCase): YakuId[] {
  return (evaluateCase(win)?.yaku ?? []).map(({ id }) => id).filter((id) => BASIC_OF[id] === undefined)
}

export function sameYakuSet(picked: readonly BasicYaku[], expected: readonly BasicYaku[]): boolean {
  return picked.length === expected.length && expected.every((yaku) => picked.includes(yaku))
}
