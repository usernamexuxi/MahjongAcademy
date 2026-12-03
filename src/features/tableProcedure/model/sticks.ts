/** 점봉(点棒) 종류. 큰 것부터. */
export const STICK_VALUES = [10000, 5000, 1000, 500, 100] as const

export type StickValue = (typeof STICK_VALUES)[number]

export type Sticks = Readonly<Record<StickValue, number>>

/** 25,000점 시작의 일반적인 배분(책 §1.2.3): 1만 1개, 5천 2개, 1천 4개, 5백 1개, 백 5개. */
export const STARTING_STICKS: Sticks = { 10000: 1, 5000: 2, 1000: 4, 500: 1, 100: 5 }

export const NO_STICKS: Sticks = { 10000: 0, 5000: 0, 1000: 0, 500: 0, 100: 0 }

export function sticksTotal(sticks: Sticks): number {
  return STICK_VALUES.reduce((sum, value) => sum + value * sticks[value], 0)
}

export function withStick(sticks: Sticks, value: StickValue, delta: 1 | -1): Sticks {
  return { ...sticks, [value]: sticks[value] + delta }
}

/** from 에서 taken 을 뺀 남은 점봉. */
export function sticksLeft(from: Sticks, taken: Sticks): Sticks {
  return { 10000: from[10000] - taken[10000], 5000: from[5000] - taken[5000], 1000: from[1000] - taken[1000], 500: from[500] - taken[500], 100: from[100] - taken[100] }
}

/** stock 에서 거스름 없이 딱 amount 를 낼 수 있는가. 종류·개수가 적어 모든 조합을 본다. */
export function canPayExactly(amount: number, stock: Sticks): boolean {
  const reachable = STICK_VALUES.reduce<Set<number>>((sums, value) => {
    const next = new Set<number>()
    for (const sum of sums) {
      for (let count = 0; count <= stock[value]; count++) next.add(sum + value * count)
    }
    return next
  }, new Set([0]))
  return reachable.has(amount)
}
