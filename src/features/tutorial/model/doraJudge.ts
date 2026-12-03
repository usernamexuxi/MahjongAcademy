import type { TileKind } from '../../../engine/tiles/tile'
import { doraOf } from '../../../engine/tiles/tile'
import type { Notation } from '../content/types'
import { onlyKind } from './judge'

/** 표시패의 도라. 엔진 점수 계산과 같은 doraOf 를 쓴다. */
export function doraFor(indicator: Notation): TileKind {
  return doraOf(onlyKind(indicator))
}
