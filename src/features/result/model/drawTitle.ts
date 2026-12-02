import type { RoundResult } from '../../../engine/game/types'
import { ko } from '../../../shared/i18n/ko'

export type DrawResult = Exclude<RoundResult, { type: 'win' }>

/** 유국 창 제목. 도중유국은 묶음 이름 대신 실제 사유를 쓴다. */
export function drawTitle(result: DrawResult): string {
  return result.type === 'abortive' ? ko.result.abortive[result.reason] : ko.result.outcome.exhaustive
}
