import { shuffle } from '../../../engine/tiles/rng'
import { addOffsets, diceSum, rollDice, SEAT_OFFSETS, seatByDice, type Dice, type SeatOffset } from './dice'

/**
 * 자리 정하기. 엎어 둔 바람패 넷(東南西北 = 0~3)의 순서. 동을 뽑은 사람이 가동(仮東)이 되고
 * 나머지는 가동에게서 반시계로 남·서·북 순서로 앉으므로, 뽑은 바람패 번호가 곧 가동 기준 자리다.
 */
export function shuffledWinds(rng: () => number): SeatOffset[] {
  return shuffle(SEAT_OFFSETS, rng)
}

/**
 * 친 정하기. 가동이 굴린 합으로 두 번째로 굴릴 사람을 정하고, 그 사람이 굴린 합으로 첫 친(起家)을 정한다.
 * 책(한 권으로 익히는 리치 마작 §2.1)의 두 번째 결과 「가동 기준」은 두 번째로 굴린 사람(두 번째 가동) 기준으로 읽는다.
 */
export interface DealerDecision {
  first: Dice
  second: Dice
  /** 가동에게서 본 두 번째로 굴리는 사람. */
  secondRoller: SeatOffset
  /** 두 번째로 굴린 사람에게서 본 첫 친. */
  dealerFromSecond: SeatOffset
  /** 가동에게서 본 첫 친. */
  dealer: SeatOffset
}

export function decideDealer(first: Dice, second: Dice): DealerDecision {
  const secondRoller = seatByDice(diceSum(first))
  const dealerFromSecond = seatByDice(diceSum(second))
  return { first, second, secondRoller, dealerFromSecond, dealer: addOffsets(secondRoller, dealerFromSecond) }
}

export function rollDealerDecision(rng: () => number): DealerDecision {
  return decideDealer(rollDice(rng), rollDice(rng))
}

/** 배패를 시작할 패산. 친이 굴린 합으로 친에게서 반시계로 센 자리 앞의 패산을 고르고, 오른쪽에서 합만큼 단을 떼어 놓는다. */
export interface WallBreak {
  dice: Dice
  /** 친에게서 본 패산 주인. */
  wallOwner: SeatOffset
  /** 패산 오른쪽 끝에서 떼어 놓는 단 수. */
  stacksFromRight: number
}

export function breakWall(dice: Dice): WallBreak {
  const sum = diceSum(dice)
  return { dice, wallOwner: seatByDice(sum), stacksFromRight: sum }
}

/** 배패: 4장씩 세 번, 1장씩 한 번이면 13장. 친은 첫 쯔모패까지 마지막에 2장을 한꺼번에 가져가 14장. */
export const DEAL_ROUNDS = [4, 4, 4, 1] as const
export const DEALER_EXTRA = 1

export function dealtTiles(isDealer: boolean): number {
  const base = DEAL_ROUNDS.reduce((sum, n) => sum + n, 0)
  return isDealer ? base + DEALER_EXTRA : base
}

/** 왕패(王牌) 7단 14장. 도라 표시패는 왕패 왼쪽에서 3번째 윗장. */
export const DEAD_WALL_STACKS = 7
