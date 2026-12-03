import { isHonor, numberOf, type Tile, type TileKind } from '../tiles/tile'
import { isSuukanPending } from './abortive'
import { clearIppatsu, establishRiichi, markPassedTile, nextSeat, withPlayer } from './flow'
import { completeKan, countKans, MAX_KANS } from './kan'
import { ronWin } from './legal'
import { SEATS } from './roundSetup'
import type { Meld, PlayerState, RoundAction, RoundState, Seat } from './types'

type CallAction = Extract<RoundAction, { type: 'chi' | 'pon' | 'daiminkan' }>
type Options = Partial<Record<Seat, RoundAction[]>>

/** 치할 패를 기준으로 손에서 낼 두 장의 자리(같은 무늬 안의 숫자 차). */
const CHI_SHAPES: readonly (readonly [number, number])[] = [
  [-2, -1],
  [-1, 1],
  [1, 2],
]
const SUJI_GAP = 3
const KAN_FROM_HAND = 3
/** 한 타패에 선언이 겹치면 앞 묶음이 이긴다(론 > 퐁·대명깡 > 치). */
export const PRIORITY: readonly RoundAction['type'][][] = [['ron'], ['pon', 'daiminkan'], ['chi']]

function shifted(kind: TileKind, offset: number): TileKind | null {
  if (isHonor(kind)) return null
  const number = numberOf(kind) + offset
  return number >= 1 && number <= 9 ? kind + offset : null
}

/** 같은 kind 라도 빨간 5와 일반 패는 고르는 의미가 다르므로 하나씩 대표로 둔다. */
function representatives(hand: readonly Tile[], kind: TileKind): Tile[] {
  const plain = hand.find((tile) => tile.kind === kind && !tile.red)
  const red = hand.find((tile) => tile.kind === kind && tile.red)
  return [plain, red].filter((tile): tile is Tile => tile !== undefined)
}

/** 쿠이카에(울어바꿈) 금지 kind: 운 패와 같은 패, 치라면 양끝을 늘린 쪽의 스지 반대편 패. */
function kuikaeKinds(called: Tile, fromHand: readonly Tile[]): TileKind[] {
  const kinds = fromHand.map((tile) => tile.kind)
  if (kinds.every((kind) => kind === called.kind)) return [called.kind]
  const lowest = Math.min(...kinds)
  const highest = Math.max(...kinds)
  const sujiOffset = called.kind < lowest ? SUJI_GAP : called.kind > highest ? -SUJI_GAP : null
  const suji = sujiOffset === null ? null : shifted(called.kind, sujiOffset)
  return suji === null ? [called.kind] : [called.kind, suji]
}

/** 울고 나서 버릴 수 있는 패가 한 장이라도 남는가. 없으면 그 울음 자체가 선택지에 없다. */
function leavesDiscard(hand: readonly Tile[], fromHand: readonly Tile[], called: Tile): boolean {
  const forbidden = kuikaeKinds(called, fromHand)
  const used = new Set(fromHand.map((tile) => tile.id))
  return hand.some((tile) => !used.has(tile.id) && !forbidden.includes(tile.kind))
}

function chiActions(player: PlayerState, seat: Seat, called: Tile): RoundAction[] {
  const pairs = CHI_SHAPES.flatMap(([a, b]) => {
    const first = shifted(called.kind, a)
    const second = shifted(called.kind, b)
    if (first === null || second === null) return []
    const seconds = representatives(player.hand, second)
    return representatives(player.hand, first).flatMap((x) => seconds.map((y) => [x, y] as const))
  })
  return pairs
    .filter((pair) => leavesDiscard(player.hand, pair, called))
    .map(([x, y]): RoundAction => ({ seat, type: 'chi', tileIds: [x.id, y.id] }))
}

/** 대명깡에 쓸 손패. 같은 kind 를 전부 내므로 고를 것이 없다. */
function sameKindTiles(hand: readonly Tile[], kind: TileKind): Tile[] {
  return hand.filter((tile) => tile.kind === kind).sort((a, b) => a.id - b.id)
}

/**
 * 퐁에 낼 두 장의 조합. 빨간 5는 울음에 넣든 손에 남기든 결과가 달라지므로 일반 둘·빨강 섞음·빨강 둘을
 * 각각 하나씩만 둔다. 같은 종류끼리는 어느 패를 내도 결과가 같다.
 */
function ponPairs(hand: readonly Tile[], kind: TileKind): [Tile, Tile][] {
  const same = sameKindTiles(hand, kind)
  const plain = same.filter((tile) => !tile.red)
  const red = same.filter((tile) => tile.red)
  const candidates: [Tile | undefined, Tile | undefined][] = [
    [plain[0], plain[1]],
    [plain[0], red[0]],
    [red[0], red[1]],
  ]
  return candidates.filter((pair): pair is [Tile, Tile] => pair[0] !== undefined && pair[1] !== undefined)
}

function ponKanActions(state: RoundState, seat: Seat, called: Tile): RoundAction[] {
  const hand = state.players[seat].hand
  const pons: RoundAction[] = ponPairs(hand, called.kind)
    .filter((pair) => leavesDiscard(hand, pair, called))
    .map(([x, y]) => ({ seat, type: 'pon', tileIds: [x.id, y.id] }))
  const canKan = sameKindTiles(hand, called.kind).length >= KAN_FROM_HAND && countKans(state) < MAX_KANS
  return canKan ? [...pons, { seat, type: 'daiminkan' }] : pons
}

/**
 * 국의 마지막 타패(패산이 빈 뒤)는 론만 된다. 리치한 사람은 론 말고 울 수 없다.
 * 4깡 뒤 타패는 통과하는 순간 사깡유국이므로 울음을 받지 않는다.
 */
function callActions(state: RoundState, seat: Seat, called: Tile, discarder: Seat): RoundAction[] {
  const player = state.players[seat]
  if (seat === discarder || player.riichi !== 'none') return []
  if (state.wall.live.length === 0 || isSuukanPending(state)) return []
  const chi = seat === nextSeat(discarder) ? chiActions(player, seat, called) : []
  return [...ponKanActions(state, seat, called), ...chi]
}

/** 타패 직후 각 자리가 고를 수 있는 선언(pass 포함). 선언할 것이 없는 자리는 키가 없다. */
export function callOptionsAfterDiscard(state: RoundState): Options {
  const last = state.lastDiscard
  const options: Options = {}
  if (last === null) return options
  for (const seat of SEATS) {
    const ron: RoundAction[] = ronWin(state, seat) === null ? [] : [{ seat, type: 'ron' }]
    const calls = callActions(state, seat, last.tile, last.seat)
    if (ron.length + calls.length === 0) continue
    options[seat] = [...ron, ...calls, { seat, type: 'pass' }]
  }
  return options
}

/** 가깡·안깡 선언 직후 창깡할 수 있는 자리. 안깡은 국사무쌍만 된다(ronWin 이 거른다). */
export function chankanOptions(state: RoundState): Options {
  const options: Options = {}
  for (const seat of SEATS) {
    if (ronWin(state, seat) === null) continue
    options[seat] = [
      { seat, type: 'ron' },
      { seat, type: 'pass' },
    ]
  }
  return options
}

/**
 * 한 타패에 모인 응답 가운데 실제로 처리할 것. 론 > 퐁·깡 > 치.
 * 론은 방총자 다음 자리부터 순서대로 전부(더블론·트리플론 판정은 받는 쪽이 한다). 모두 넘기면 빈 배열.
 */
export function resolveCalls(responses: Partial<Record<Seat, RoundAction>>, discarder: Seat): RoundAction[] {
  const inTurnOrder = [1, 2, 3]
    .map((offset) => responses[((discarder + offset) % SEATS.length) as Seat])
    .filter((action): action is RoundAction => action !== undefined)
  for (const types of PRIORITY) {
    const chosen = inTurnOrder.filter((action) => types.includes(action.type))
    if (chosen.length === 0) continue
    return types.includes('ron') ? chosen : chosen.slice(0, 1)
  }
  return []
}

function tilesFromHand(hand: readonly Tile[], action: CallAction, called: Tile): Tile[] {
  if (action.type === 'daiminkan') return sameKindTiles(hand, called.kind).slice(0, KAN_FROM_HAND)
  return hand.filter((tile) => action.tileIds.includes(tile.id))
}

/**
 * 치·퐁·대명깡 적용. 리치 선언패를 울었으면 리치를 먼저 성립시키고(리치봉 지불), 울음이 모든 일발을 지운다.
 * 치·퐁은 쯔모 없이 우는 사람이 타패하고, 대명깡은 린샹패를 쯔모한다.
 */
export function applyCall(state: RoundState, action: CallAction): RoundState {
  const last = state.lastDiscard
  if (last === null) throw new Error('울 타패가 없습니다')
  const base = markPassedTile(establishRiichi(state, last), last.seat, last.tile.kind)
  const caller = base.players[action.seat]
  const fromHand = tilesFromHand(caller.hand, action, last.tile)
  const type = action.type === 'daiminkan' ? 'minkan' : action.type
  const kanOrder = type === 'minkan' ? { kanOrder: countKans(base) + 1 } : {}
  const tiles = [...fromHand, last.tile].sort((a, b) => a.kind - b.kind || a.id - b.id)
  const meld: Meld = { type, tiles, calledFrom: last.seat, ...kanOrder }
  const used = new Set(fromHand.map((tile) => tile.id))
  const discarder = base.players[last.seat]
  const pond = discarder.pond.map((entry, index) =>
    index === discarder.pond.length - 1 ? { ...entry, called: true } : entry,
  )
  let next = withPlayer(base, last.seat, { ...discarder, pond })
  next = withPlayer(next, action.seat, {
    ...caller,
    hand: caller.hand.filter((tile) => !used.has(tile.id)),
    melds: [...caller.melds, meld],
  })
  next = { ...clearIppatsu(next), callMade: true, pendingCalls: null, turn: action.seat, drawn: null }
  if (action.type === 'daiminkan') return completeKan(next, action.seat)
  return { ...next, phase: 'awaitDiscard', rinshan: false, kuikae: kuikaeKinds(last.tile, fromHand) }
}
