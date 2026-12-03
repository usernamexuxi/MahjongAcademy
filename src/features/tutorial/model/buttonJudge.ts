import type { ButtonKey, ButtonScene } from '../content/types'

/**
 * 장면마다 눌러야 할 버튼. 대국 화면(features/table 의 버튼 줄)은 엔진이 허락한 행동만 버튼으로 내고,
 * 남의 타패로 완성 = 론, 내 쯔모로 완성 = 쯔모, 울지 않음 = 넘기기다. 이 표가 그 규칙을 적은 정본이다.
 */
const BUTTON_FOR_SCENE: Readonly<Record<ButtonScene, ButtonKey>> = {
  declineCall: 'pass',
  winOnDiscard: 'ron',
  winOnDraw: 'tsumo',
}

export function buttonFor(scene: ButtonScene): ButtonKey {
  return BUTTON_FOR_SCENE[scene]
}
