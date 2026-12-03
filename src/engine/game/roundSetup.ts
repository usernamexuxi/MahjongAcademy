import { parseTiles } from '../tiles/notation'
import { createRng, shuffle } from '../tiles/rng'
import type { Tile } from '../tiles/tile'
import { buildWall, orderedTiles, type Wall } from '../tiles/wall'
import { drawFromLive } from './draw'
import { waitKindsOf } from './furiten'
import type { PlayerState, RoundConfig, RoundState, Seat } from './types'

export const SEATS: readonly Seat[] = [0, 1, 2, 3]
export const HAND_SIZE = 13
const DEAD_WALL_SIZE = 14
const TOTAL_TILES = 136
const LIVE_AFTER_DEAL = TOTAL_TILES - DEAD_WALL_SIZE - HAND_SIZE * SEATS.length

type Preset = NonNullable<RoundConfig['preset']>

interface Deal {
  hands: Record<Seat, Tile[]>
  wall: Wall
}

function byId(a: Tile, b: Tile): number {
  return a.id - b.id
}

function dealFromWall(config: RoundConfig): Deal {
  const wall = buildWall(config.rules, config.seed)
  const hands: Record<Seat, Tile[]> = { 0: [], 1: [], 2: [], 3: [] }
  for (const [order, seat] of SEATS.map((offset) => ((config.dealer + offset) % SEATS.length) as Seat).entries()) {
    hands[seat] = wall.live.slice(order * HAND_SIZE, (order + 1) * HAND_SIZE).sort(byId)
  }
  return { hands, wall: { ...wall, live: wall.live.slice(HAND_SIZE * SEATS.length) } }
}

/** 프리셋 표기들을 한 번에 읽어야 같은 패가 두 자리에 동시에 들어가는 것을 막을 수 있다. */
function parsePresetParts(preset: Preset): Tile[][] {
  const notations = [...SEATS.map((seat) => preset.hands[seat]), preset.draws, preset.deadWall ?? '']
  const sizes = notations.map((notation) => parseTiles(notation).length)
  const all = parseTiles(notations.join(''))
  let offset = 0
  return sizes.map((size) => {
    const part = all.slice(offset, offset + size)
    offset += size
    return part
  })
}

function assertPresetSizes(parts: Tile[][]): void {
  SEATS.forEach((seat) => {
    const size = parts[seat]?.length
    if (size !== HAND_SIZE) throw new Error(`프리셋 손은 ${HAND_SIZE}장이어야 합니다: ${seat}번 자리 ${size}장`)
  })
  const draws = parts[SEATS.length]?.length ?? 0
  const dead = parts[SEATS.length + 1]?.length ?? 0
  if (draws > LIVE_AFTER_DEAL) throw new Error(`프리셋 쯔모는 ${LIVE_AFTER_DEAL}장까지입니다: ${draws}장`)
  if (dead > DEAD_WALL_SIZE) throw new Error(`프리셋 왕패는 ${DEAD_WALL_SIZE}장까지입니다: ${dead}장`)
}

/** parseTiles 는 규칙을 모르므로, 같은 id 가 이 규칙에서 빨간 패인지 여기서 맞춰 본다. */
function assertRedConsistent(tiles: Tile[], canonical: Tile[]): void {
  for (const tile of tiles) {
    if (canonical[tile.id]?.red === tile.red) continue
    throw new Error(
      tile.red
        ? '빨간 5를 쓰지 않는 규칙인데 프리셋에 빨간 5(0)가 있습니다'
        : '빨간 5가 있는 규칙에서는 일반 5를 3장까지만 쓸 수 있습니다(넷째는 0 으로 적습니다)',
    )
  }
}

function dealFromPreset(config: RoundConfig, preset: Preset): Deal {
  const parts = parsePresetParts(preset)
  assertPresetSizes(parts)
  const canonical = orderedTiles(config.rules)
  const used = parts.flat()
  assertRedConsistent(used, canonical)
  const usedIds = new Set(used.map((tile) => tile.id))
  const rest = shuffle(
    canonical.filter((tile) => !usedIds.has(tile.id)),
    createRng(config.seed),
  )
  const draws = parts[SEATS.length] ?? []
  const liveFill = LIVE_AFTER_DEAL - draws.length
  const hands: Record<Seat, Tile[]> = { 0: [], 1: [], 2: [], 3: [] }
  for (const seat of SEATS) hands[seat] = [...(parts[seat] ?? [])].sort(byId)
  const wall: Wall = {
    live: [...draws, ...rest.slice(0, liveFill)],
    dead: [...(parts[SEATS.length + 1] ?? []), ...rest.slice(liveFill)],
    doraIndicatorCount: 1,
  }
  return { hands, wall }
}

function freshPlayer(hand: Tile[]): PlayerState {
  return {
    hand,
    melds: [],
    pond: [],
    riichi: 'none',
    ippatsu: false,
    furiten: { permanent: false, temporary: false, riichi: false },
    waits: waitKindsOf(hand, []),
  }
}

/** 배패 후 친이 첫 패를 쯔모한 상태(친 14장)로 시작한다. */
export function setupRound(config: RoundConfig): RoundState {
  const deal = config.preset === undefined ? dealFromWall(config) : dealFromPreset(config, config.preset)
  const { tile, wall } = drawFromLive(deal.wall)
  const players: Record<Seat, PlayerState> = {
    0: freshPlayer(deal.hands[0]),
    1: freshPlayer(deal.hands[1]),
    2: freshPlayer(deal.hands[2]),
    3: freshPlayer(deal.hands[3]),
  }
  const dealer = players[config.dealer]
  players[config.dealer] = { ...dealer, hand: [...dealer.hand, tile] }
  return {
    phase: 'awaitDiscard',
    turn: config.dealer,
    players,
    wall,
    drawn: tile,
    lastDiscard: null,
    pendingCalls: null,
    result: null,
    log: [],
    rules: config.rules,
    seed: config.seed,
    roundWind: config.roundWind,
    dealer: config.dealer,
    honba: config.honba,
    riichiSticks: config.riichiSticks,
    scores: { ...config.scores },
    callMade: false,
    kuikae: [],
    rinshan: false,
    kanClaim: null,
  }
}
