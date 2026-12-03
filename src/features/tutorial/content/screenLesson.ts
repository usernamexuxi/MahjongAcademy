import { ko } from '../../../shared/i18n/ko'
import type { ButtonLabels } from '../../../shared/i18n/tutorialScreenKo'
import type { Lesson } from './types'

/** 실제 대국 화면의 버튼 문구 그대로. 설명 문장과 보기 버튼이 모두 이것을 쓴다. */
export const BUTTON_LABELS: ButtonLabels = {
  chi: ko.action.chi,
  pon: ko.action.pon,
  kan: ko.action.kan,
  ron: ko.action.ron,
  tsumo: ko.action.tsumo,
  riichi: ko.action.riichi,
  pass: ko.action.pass,
  nextRound: ko.result.nextRound,
}

const text = ko.tutorial.lessons.screen
const b = BUTTON_LABELS
const CALL_HAND = '123m456p78s4z5566z'

export const screenLesson: Lesson = {
  id: 'screen',
  title: text.title,
  summary: text.summary,
  pages: [
    { kind: 'explain', id: 'layout', text: text.layout, diagram: 'table' },
    { kind: 'explain', id: 'center', text: text.center },
    { kind: 'explain', id: 'discard', text: text.discard },
    { kind: 'explain', id: 'calls', text: text.calls(b) },
    { kind: 'explain', id: 'call-rules', text: text.callRules(b) },
    { kind: 'explain', id: 'pass', text: text.pass(b) },
    { kind: 'explain', id: 'ron-now', text: text.ronNow(b) },
    { kind: 'explain', id: 'tsumo-now', text: text.tsumoNow(b) },
    { kind: 'explain', id: 'riichi', text: text.riichi(b) },
    { kind: 'explain', id: 'end', text: text.end(b) },
    { kind: 'call', id: 'q-pon-one', hand: CALL_HAND, tile: '4z', from: 'left', call: 'pon', claimCan: false },
    { kind: 'call', id: 'q-pon-two', hand: CALL_HAND, tile: '5z', from: 'right', call: 'pon', claimCan: true },
    { kind: 'call', id: 'q-chi-across', hand: '24m456p789s4z5566z', tile: '3m', from: 'across', call: 'chi', claimCan: false },
    { kind: 'button', id: 'q-decline', scene: 'declineCall', choices: ['pon', 'pass', 'ron'], claim: 'pass' },
    { kind: 'button', id: 'q-ron-now', scene: 'winOnDiscard', choices: ['pass', 'ron', 'tsumo'], claim: 'ron' },
    { kind: 'button', id: 'q-tsumo-now', scene: 'winOnDraw', choices: ['ron', 'tsumo', 'riichi'], claim: 'tsumo' },
  ],
}
