import { useState } from 'react'
import { STANDARD_RULES } from '../engine/rules/ruleset'
import type { MatchOptions } from '../features/home'
import { TableScreen } from '../features/table'

const SEED_RANGE = 2 ** 32

/** 홈 화면이 생기기 전까지는 동풍전·표준 규칙으로 바로 대국을 연다. 시드는 엔진 밖이라 Math.random 을 쓴다. */
function defaultOptions(): MatchOptions {
  return {
    length: 'east',
    redFives: STANDARD_RULES.redFives,
    kuitan: STANDARD_RULES.kuitan,
    seed: Math.floor(Math.random() * SEED_RANGE),
  }
}

export function App() {
  const [options] = useState(defaultOptions)
  return <TableScreen options={options} />
}
