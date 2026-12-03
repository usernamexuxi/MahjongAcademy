/** 자리를 「기준인 사람에게서 반시계 방향으로 몇 번째인가」로 센다. 0 = 자기 자신, 1 = 오른쪽, 2 = 맞은편, 3 = 왼쪽. */
export type SeatOffset = 0 | 1 | 2 | 3

export const SEAT_OFFSETS: readonly SeatOffset[] = [0, 1, 2, 3]

export type Dice = readonly [number, number]

const DIE_FACES = 6

export function rollDie(rng: () => number): number {
  return Math.floor(rng() * DIE_FACES) + 1
}

export function rollDice(rng: () => number): Dice {
  return [rollDie(rng), rollDie(rng)]
}

export function diceSum(dice: Dice): number {
  return dice[0] + dice[1]
}

/** 눈의 합을 굴린 사람부터 반시계로 센 자리. 1·5·9 = 자신, 2·6·10 = 오른쪽, 3·7·11 = 맞은편, 4·8·12 = 왼쪽. */
export function seatByDice(sum: number): SeatOffset {
  return ((sum - 1) % SEAT_OFFSETS.length) as SeatOffset
}

/** 기준 자리에서 offset 만큼 더 간 자리(둘 다 같은 기준에서 반시계). */
export function addOffsets(a: SeatOffset, b: SeatOffset): SeatOffset {
  return ((a + b) % SEAT_OFFSETS.length) as SeatOffset
}
