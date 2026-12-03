import { dangerAgainst, tierRank, type DangerReason, type DangerTier } from '../../../ai/danger'
import type { PondEntry, Seat } from '../../../engine/game/types'
import type { PlayerView } from '../../../engine/game/view'
import { parseTiles } from '../../../engine/tiles/notation'
import type { Tile, TileKind } from '../../../engine/tiles/tile'
import type { DangerProblem } from '../content/types'

/** 리치한 사람(대면)과, 리치 뒤 패를 넘겨 준 사람(상가). */
export const RIICHI_SEAT: Seat = 2
const PASSING_SEAT: Seat = 3
const SEATS = 4
const EAST = 27
const START_SCORE = 25000
/** 리치 뒤라 패산은 넉넉히 남았다고 둔다. 위험도는 패산 장수를 보지 않는다. */
const WALL_REMAINING = 40

export interface DangerScene {
  view: PlayerView
  /** 화면에 그릴 패(id 가 서로 겹치지 않는다). */
  hand: Tile[]
  riichiPond: PondEntry[]
  passed: PondEntry[]
  doraIndicator: Tile
}

function pondOf(tiles: readonly Tile[], seat: Seat, riichiAt: number | null): PondEntry[] {
  // 대면부터 돌아가며 버렸다고 보고 순서를 매긴다.
  return tiles.map((tile, turn) => ({ tile, called: false, riichi: turn === riichiAt, order: turn * SEATS + seat }))
}

/** 리치 선언 뒤의 순서로 상가의 버림패를 놓는다(리치한 사람이 넘긴 패라 현물이 된다). */
function passedPond(tiles: readonly Tile[], riichiAt: number): PondEntry[] {
  const first = riichiAt + 1
  return tiles.map((tile, index) => ({ tile, called: false, riichi: false, order: (first + index) * SEATS + PASSING_SEAT }))
}

/** 모든 패를 한 번에 해석해 같은 패가 다섯 장이면 던지고 id 가 겹치지 않게 한다. */
function splitTiles(problem: DangerProblem): [Tile[], Tile[], Tile[], Tile] {
  const parts = [problem.hand, problem.riichiPond, problem.passed ?? '', problem.doraIndicator]
  const lengths = parts.map((part) => parseTiles(part).length)
  const all = parseTiles(parts.join(''))
  const [handLength = 0, pondLength = 0, passedLength = 0] = lengths
  const dora = all[handLength + pondLength + passedLength]
  if (dora === undefined || lengths[3] !== 1) throw new Error(`도라 표시패는 한 장이어야 합니다: ${problem.id}`)
  return [all.slice(0, handLength), all.slice(handLength, handLength + pondLength), all.slice(handLength + pondLength, handLength + pondLength + passedLength), dora]
}

export function dangerScene(problem: DangerProblem): DangerScene {
  const [hand, pondTiles, passedTiles, doraIndicator] = splitTiles(problem)
  if (problem.riichiAt < 0 || problem.riichiAt >= pondTiles.length) throw new Error(`리치 선언패 자리가 버림패 밖입니다: ${problem.id}`)
  const riichiPond = pondOf(pondTiles, RIICHI_SEAT, problem.riichiAt)
  const passed = passedPond(passedTiles, problem.riichiAt)
  const view: PlayerView = {
    seat: 0,
    hand,
    drawn: null,
    melds: { 0: [], 1: [], 2: [], 3: [] },
    ponds: { 0: [], 1: [], 2: riichiPond, 3: passed },
    riichi: { 0: 'none', 1: 'none', 2: 'riichi', 3: 'none' },
    doraIndicators: [doraIndicator.kind],
    matchLength: 'east',
    kuitan: true,
    wallRemaining: WALL_REMAINING,
    scores: { 0: START_SCORE, 1: START_SCORE, 2: START_SCORE, 3: START_SCORE },
    roundWind: EAST,
    seatWind: EAST,
    honba: 0,
    riichiSticks: 1,
    callTarget: null,
    legal: [],
  }
  return { view, hand, riichiPond, passed, doraIndicator }
}

export interface DangerOption {
  kind: TileKind
  tier: DangerTier
  reasons: DangerReason[]
}

export interface DangerAnalysis {
  /** 안전한 것부터(같은 단계면 패 순서). */
  options: DangerOption[]
  safest: TileKind[]
}

/** 정답은 위험도 모델(src/ai/danger)이 가장 안전하다고 본 단계의 패 전부다. */
export function analyzeDanger(scene: DangerScene): DangerAnalysis {
  const kinds = [...new Set(scene.hand.map((tile) => tile.kind))]
  const options = kinds
    .map((kind) => {
      const danger = dangerAgainst(scene.view, RIICHI_SEAT, kind)
      return { kind, tier: danger.tier, reasons: danger.reasons }
    })
    .sort((a, b) => tierRank(a.tier) - tierRank(b.tier) || a.kind - b.kind)
  const top = options[0]
  if (top === undefined) throw new Error('빈 손입니다')
  return { options, safest: options.filter((option) => option.tier === top.tier).map((option) => option.kind) }
}
