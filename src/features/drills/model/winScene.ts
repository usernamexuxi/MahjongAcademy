import type { Meld, Seat } from '../../../engine/game/types'
import { STANDARD_RULES } from '../../../engine/rules/ruleset'
import { evaluateWin, type ScoreResult, type WinInput } from '../../../engine/scoring/evaluate'
import { parseKinds, parseTiles } from '../../../engine/tiles/notation'
import type { Tile, TileKind } from '../../../engine/tiles/tile'
import type { SceneMeld, WinScene, Wind } from '../content/types'

export const WIND_KINDS: Record<Wind, TileKind> = { east: 27, south: 28, west: 29, north: 30 }

// 울음을 준 자리는 역·점수에 쓰이지 않는다. 치는 상가에게서만 받으므로 상가로 둔다.
const LEFT_SEAT: Seat = 3
const ACROSS_SEAT: Seat = 2

export interface SceneTiles {
  closed: Tile[]
  winTile: Tile
  melds: Meld[]
}

export function isDealer(scene: WinScene): boolean {
  return scene.seatWind === 'east'
}

export function doraIndicatorKinds(scene: WinScene): TileKind[] {
  return scene.doraIndicator === undefined ? [] : parseKinds(scene.doraIndicator)
}

function calledFrom(meld: SceneMeld): Seat | null {
  if (meld.type === 'ankan') return null
  return meld.type === 'chi' ? LEFT_SEAT : ACROSS_SEAT
}

/**
 * 장면의 패를 한 표기로 이어 읽어 같은 패가 서로 다른 id 를 받게 한다(화면 key·5장 이상 검출).
 * 도라 표시패도 실제 패 한 장이라 함께 읽어 같은 패가 다섯 장이 되면 예외가 난다.
 */
export function sceneTiles(scene: WinScene): SceneTiles {
  const melds = scene.melds ?? []
  const all = parseTiles(scene.hand + scene.win + melds.map((meld) => meld.tiles).join('') + (scene.doraIndicator ?? ''))
  const closedCount = parseKinds(scene.hand + scene.win).length
  const closed = all.slice(0, closedCount)
  const winTile = closed[closedCount - 1]
  if (winTile === undefined) throw new Error(`화료패가 없습니다: ${scene.hand}`)
  let offset = closedCount
  const builtMelds = melds.map((meld): Meld => {
    const size = parseKinds(meld.tiles).length
    const tiles = all.slice(offset, offset + size)
    offset += size
    return { type: meld.type, tiles, calledFrom: calledFrom(meld) }
  })
  return { closed, winTile, melds: builtMelds }
}

export function sceneInput(scene: WinScene): WinInput {
  const { closed, winTile, melds } = sceneTiles(scene)
  const special = new Set(scene.special ?? [])
  return {
    closedTiles: closed,
    melds,
    winTile,
    doraIndicators: doraIndicatorKinds(scene),
    uraIndicators: [],
    situation: {
      isTsumo: scene.tsumo,
      seatWind: WIND_KINDS[scene.seatWind],
      roundWind: WIND_KINDS[scene.roundWind],
      riichi: scene.riichi ?? 'none',
      ippatsu: special.has('ippatsu'),
      haitei: special.has('haitei'),
      houtei: special.has('houtei'),
      rinshan: special.has('rinshan'),
      chankan: special.has('chankan'),
      firstTurnTsumo: special.has('firstTurn'),
      isDealer: isDealer(scene),
    },
    rules: STANDARD_RULES,
  }
}

/** 엔진 판정. 역이 하나도 없으면 null(화료할 수 없다). */
export function sceneScore(scene: WinScene): ScoreResult | null {
  return evaluateWin(sceneInput(scene))
}
