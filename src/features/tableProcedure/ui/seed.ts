const SEED_RANGE = 2 ** 32

/** 새 연습의 시드. 모델은 시드만 받아 같은 시드면 같은 판을 만든다 — 무작위는 화면 쪽 이곳뿐이다. */
export function newSeed(): number {
  return Math.floor(Math.random() * SEED_RANGE)
}
