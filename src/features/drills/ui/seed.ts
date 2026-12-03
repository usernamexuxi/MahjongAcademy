const SEED_RANGE = 2 ** 32

/** 새 문제의 시드. 모델·엔진은 시드만 받아 같은 시드면 같은 문제를 낸다 — 무작위는 화면 쪽 이곳뿐이다. */
export function newSeed(): number {
  return Math.floor(Math.random() * SEED_RANGE)
}
