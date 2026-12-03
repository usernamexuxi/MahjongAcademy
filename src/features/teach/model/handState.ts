import type { Meld } from '../../../engine/game/types'
import type { PlayerView } from '../../../engine/game/view'
import { toCounts } from '../../../engine/hand/counts'
import { shanten } from '../../../engine/hand/shanten'
import { evaluateWin, type ScoreResult } from '../../../engine/scoring/evaluate'
import type { RuleSet } from '../../../engine/rules/ruleset'
import type { Tile } from '../../../engine/tiles/tile'

const EAST = 27
const HAND_BLOCKS = 4

export function ownMelds(view: PlayerView): Meld[] {
  return view.melds[view.seat]
}

/** 안깡 말고 울음이 있으면 멘젠이 아니다. */
export function isOpen(view: PlayerView): boolean {
  return ownMelds(view).some((meld) => meld.type !== 'ankan')
}

/** 쯔모하기 전의 손(13 − 3×울음 장). 자기 차례에 쯔모했으면 그 패를 뺀다. */
export function handBeforeDraw(view: PlayerView): Tile[] {
  const drawn = view.drawn
  return drawn === null ? [...view.hand] : view.hand.filter((tile) => tile.id !== drawn.id)
}

/** 한 장을 기다리는 장수(13 − 3×울음)인가. 울고 나서 버리기 전에는 아니다. */
export function isWaitingSize(tiles: readonly Tile[], meldCount: number): boolean {
  return tiles.length === 1 + 3 * (HAND_BLOCKS - meldCount)
}

export function shantenOf(tiles: readonly Tile[], meldCount: number): number {
  return shanten(toCounts(tiles.map((tile) => tile.kind)), meldCount).min
}

/** 화료패까지 넣은 닫힌 손이 화료 모양(몸통 4 + 머리, 치또이·국사 포함)인가. */
export function isCompleteShape(closedWithWin: readonly Tile[], meldCount: number): boolean {
  if (closedWithWin.length !== 2 + 3 * (HAND_BLOCKS - meldCount)) return false
  return shantenOf(closedWithWin, meldCount) === -1
}

export interface WinTry {
  /** 화료패를 넣은 닫힌 손. */
  closed: Tile[]
  winTile: Tile
  isTsumo: boolean
}

/**
 * 사람이 보는 정보만으로 매긴 화료 점수. 역이 없으면 null.
 * 일발·영상개화·창깡·첫 순은 뷰로 알 수 없어 없는 것으로 본다 — 그것들은 역을 더할 뿐이라
 * 「역이 없다」고 잘못 말하는 쪽으로만 틀릴 수 있고, 그래서 호출하는 쪽은 엔진의 화료 버튼 유무를 함께 본다.
 */
export function scoreFromView(view: PlayerView, rules: RuleSet, attempt: WinTry): ScoreResult | null {
  const lastTile = view.wallRemaining === 0
  return evaluateWin({
    closedTiles: attempt.closed,
    melds: ownMelds(view),
    winTile: attempt.winTile,
    doraIndicators: view.doraIndicators,
    uraIndicators: [],
    situation: {
      isTsumo: attempt.isTsumo,
      seatWind: view.seatWind,
      roundWind: view.roundWind,
      riichi: view.riichi[view.seat],
      ippatsu: false,
      haitei: attempt.isTsumo && lastTile,
      houtei: !attempt.isTsumo && lastTile,
      rinshan: false,
      chankan: false,
      firstTurnTsumo: false,
      isDealer: view.seatWind === EAST,
    },
    rules,
  })
}
