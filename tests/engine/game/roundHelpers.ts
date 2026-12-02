import { expect } from 'vitest'
import { applyAction, createRound } from '../../../src/engine/game/round'
import type { RoundAction, RoundConfig, RoundState, Seat } from '../../../src/engine/game/types'
import { STANDARD_RULES, type RuleSet } from '../../../src/engine/rules/ruleset'
import { parseKinds } from '../../../src/engine/tiles/notation'

export const EAST = 27
export const SEATS: readonly Seat[] = [0, 1, 2, 3]
export const TOTAL_TILES = 136
const LIVE_DRAWS = 70

/** 서로 겹치지 않게 짠 노텐 손. 전부 흩어진 패라 쯔모기리를 계속해도 노텐이다. */
export const NOTEN_A = '147m147p147s1234z'
export const NOTEN_B = '258m258p258s5677z'
export const NOTEN_C = '369m369p369s1155z'
export const NOTEN_D = '1m5m9m2p6p9p3s6s9s3z4z6z7z'

/** 일기통관 텐파이(1p·4p 대기). 론·쯔모 모두 역이 있다. */
export const ITTSU_WAIT_14P = '123m456m789m11p23p'

export interface PresetSpec {
  hands: Record<Seat, string>
  draws?: string
  deadWall?: string
  rules?: RuleSet
  scores?: Record<Seat, number>
  honba?: number
  riichiSticks?: number
  dealer?: Seat
  seed?: number
}

export function configOf(spec: PresetSpec): RoundConfig {
  return {
    rules: spec.rules ?? STANDARD_RULES,
    seed: spec.seed ?? 7,
    roundWind: EAST,
    dealer: spec.dealer ?? 0,
    honba: spec.honba ?? 0,
    riichiSticks: spec.riichiSticks ?? 0,
    scores: spec.scores ?? { 0: 25000, 1: 25000, 2: 25000, 3: 25000 },
    preset: { hands: spec.hands, draws: spec.draws ?? '', deadWall: spec.deadWall },
  }
}

export function startRound(spec: PresetSpec): RoundState {
  const state = createRound(configOf(spec))
  assertConserved(state)
  return state
}

/** 손·버림패(울림당하지 않은 것)·울음·패산·왕패를 합쳐 136장, id 중복 없음. */
export function assertConserved(state: RoundState): void {
  const ids: number[] = [...state.wall.live, ...state.wall.dead].map((tile) => tile.id)
  for (const seat of SEATS) {
    const player = state.players[seat]
    ids.push(...player.hand.map((tile) => tile.id))
    ids.push(...player.pond.filter((entry) => !entry.called).map((entry) => entry.tile.id))
    ids.push(...player.melds.flatMap((meld) => meld.tiles.map((tile) => tile.id)))
  }
  expect(ids).toHaveLength(TOTAL_TILES)
  expect(new Set(ids).size).toBe(TOTAL_TILES)
}

export function act(state: RoundState, action: RoundAction): RoundState {
  const next = applyAction(state, action)
  assertConserved(next)
  return next
}

/** 차례인 사람이 표기한 kind 의 패를 버린다. 같은 kind 면 방금 쯔모한 패를 고른다. */
export function discardKind(state: RoundState, notation: string, riichi = false): RoundState {
  const kind = parseKinds(notation)[0]
  const seat = state.turn
  const hand = state.players[seat].hand
  const drawn = state.drawn
  const tile = drawn !== null && drawn.kind === kind ? drawn : hand.find((candidate) => candidate.kind === kind)
  if (tile === undefined) throw new Error(`손에 ${notation} 가 없습니다`)
  return act(state, { seat, type: 'discard', tileId: tile.id, riichi })
}

export function tsumogiri(state: RoundState): RoundState {
  if (state.drawn === null) throw new Error('쯔모한 패가 없습니다')
  return act(state, { seat: state.turn, type: 'discard', tileId: state.drawn.id, riichi: false })
}

export function passAll(state: RoundState): RoundState {
  let next = state
  while (next.phase === 'awaitCall' && next.pendingCalls !== null) {
    const waiting = SEATS.find(
      (seat) => next.pendingCalls?.options[seat] !== undefined && next.pendingCalls.responses[seat] === undefined,
    )
    if (waiting === undefined) throw new Error('응답할 자리가 없는데 awaitCall 입니다')
    next = act(next, { seat: waiting, type: 'pass' })
  }
  return next
}

export function step(state: RoundState): RoundState {
  return passAll(tsumogiri(state))
}

export function stepTimes(state: RoundState, times: number): RoundState {
  let next = state
  for (let i = 0; i < times; i++) next = step(next)
  return next
}

export function playToEnd(state: RoundState): RoundState {
  let next = state
  while (next.phase !== 'ended') next = step(next)
  return next
}

function tokenOf(kind: number): string {
  const suit = 'mpsz'[Math.floor(kind / 9)]
  return `${(kind % 9) + 1}${suit}`
}

/**
 * 쯔모 순서 70장 전부를 만든다. fixed 는 쯔모 순번(0 = 친의 첫 쯔모) → 패, 나머지는
 * 손·fixed 에 쓰지 않은 패 중 avoid 에 없는 kind 를 kind 순으로 채운다.
 * 빨간 5 없이 표기하므로 redFives 0 규칙과 함께 쓴다.
 */
export function fullDraws(hands: Record<Seat, string>, fixed: Record<number, string>, avoid = ''): string {
  const used = new Array<number>(34).fill(0)
  const fixedKinds = Object.values(fixed).flatMap((notation) => parseKinds(notation))
  for (const kind of [...SEATS.flatMap((seat) => parseKinds(hands[seat])), ...fixedKinds]) {
    used[kind] = (used[kind] ?? 0) + 1
  }
  const avoided = new Set(parseKinds(avoid))
  const filler: string[] = []
  for (let kind = 0; kind < 34; kind++) {
    if (avoided.has(kind)) continue
    for (let copy = used[kind] ?? 0; copy < 4; copy++) filler.push(tokenOf(kind))
  }
  const out: string[] = []
  for (let index = 0; index < LIVE_DRAWS; index++) {
    const token = fixed[index] ?? filler.shift()
    if (token === undefined) throw new Error('채울 패가 모자랍니다')
    out.push(token)
  }
  return out.join('')
}

export const NO_RED_RULES: RuleSet = { ...STANDARD_RULES, redFives: 0 }

export function sumOf(record: Record<Seat, number>): number {
  return SEATS.reduce<number>((sum, seat) => sum + record[seat], 0)
}
