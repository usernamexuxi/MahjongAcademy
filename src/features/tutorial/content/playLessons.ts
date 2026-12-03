import { ko } from '../../../shared/i18n/ko'
import { BUTTON_LABELS } from './buttonLabels'
import type { Lesson } from './types'

// 1단계: 대국 화면에서 처음 만나는 것(울기·선언 타이밍·역 맛보기·도라). 정답은 엔진으로 구하고 시험이 대조한다.

const text = ko.tutorial.lessons
const b = BUTTON_LABELS
const CALL_HAND = '35m678p234s4z5566z'
const NO_YAKU_CLOSED = '123m456p79s234s55p'

export const callsLesson: Lesson = {
  id: 'calls',
  title: text.calls.title,
  summary: text.calls.summary,
  pages: [
    { kind: 'explain', id: 'intro', text: text.calls.intro, diagram: 'seats' },
    { kind: 'explain', id: 'when', text: text.calls.when },
    { kind: 'explain', id: 'chi', text: text.calls.chi(b), example: { tiles: '345m', claim: { type: 'set', set: 'shuntsu' } } },
    { kind: 'explain', id: 'chi-only-left', text: text.calls.chiOnlyLeft(b), diagram: 'seats' },
    { kind: 'explain', id: 'pon', text: text.calls.pon(b), example: { tiles: '777p', claim: { type: 'set', set: 'koutsu' } } },
    { kind: 'explain', id: 'kan', text: text.calls.kan(b), example: { tiles: '9999s', claim: { type: 'tiles' } } },
    { kind: 'explain', id: 'choice', text: text.calls.choice(b) },
    { kind: 'explain', id: 'menzen', text: text.calls.menzen },
    { kind: 'call', id: 'q-chi-right', hand: CALL_HAND, tile: '4m', from: 'right', call: 'chi', claimCan: false },
    { kind: 'call', id: 'q-chi-left', hand: CALL_HAND, tile: '4m', from: 'left', call: 'chi', claimCan: true },
    { kind: 'call', id: 'q-chi-across', hand: CALL_HAND, tile: '4m', from: 'across', call: 'chi', claimCan: false },
    { kind: 'call', id: 'q-pon-one', hand: CALL_HAND, tile: '4z', from: 'left', call: 'pon', claimCan: false },
    { kind: 'call', id: 'q-pon-two', hand: CALL_HAND, tile: '5z', from: 'right', call: 'pon', claimCan: true },
    { kind: 'call', id: 'q-kan', hand: CALL_HAND, tile: '6z', from: 'across', call: 'kan', claimCan: false },
  ],
}

export const timingLesson: Lesson = {
  id: 'timing',
  title: text.timing.title,
  summary: text.timing.summary,
  pages: [
    { kind: 'explain', id: 'ron', text: text.timing.ron(b) },
    { kind: 'explain', id: 'tsumo', text: text.timing.tsumo(b) },
    { kind: 'explain', id: 'priority', text: text.timing.priority(b) },
    { kind: 'button', id: 'q-ron-now', scene: 'winOnDiscard', choices: ['pass', 'ron', 'tsumo'], claim: 'ron' },
    { kind: 'button', id: 'q-tsumo-now', scene: 'winOnDraw', choices: ['ron', 'tsumo', 'riichi'], claim: 'tsumo' },
    { kind: 'priority', id: 'q-priority', choices: ['chi', 'pon', 'ron'], claim: 'ron' },
  ],
}

export const yakuTeaserLesson: Lesson = {
  id: 'yakuTeaser',
  title: text.yakuTeaser.title,
  summary: text.yakuTeaser.summary,
  pages: [
    { kind: 'explain', id: 'intro', text: text.yakuTeaser.intro },
    { kind: 'explain', id: 'riichi', text: text.yakuTeaser.riichi(b) },
    { kind: 'canWin', id: 'q-no-riichi', win: { hand: NO_YAKU_CLOSED, winTile: '8s', tsumo: false, riichi: false }, claimCanWin: false },
    { kind: 'canWin', id: 'q-riichi', win: { hand: NO_YAKU_CLOSED, winTile: '8s', tsumo: false, riichi: true }, claimCanWin: true },
  ],
}

export const doraLesson: Lesson = {
  id: 'dora',
  title: text.dora.title,
  summary: text.dora.summary,
  pages: [
    { kind: 'explain', id: 'intro', text: text.dora.intro },
    { kind: 'explain', id: 'number', text: text.dora.number, example: { tiles: '9p', claim: { type: 'dora', dora: '1p' } } },
    { kind: 'explain', id: 'wind', text: text.dora.wind, example: { tiles: '4z', claim: { type: 'dora', dora: '1z' } } },
    { kind: 'explain', id: 'dragon', text: text.dora.dragon, example: { tiles: '7z', claim: { type: 'dora', dora: '5z' } } },
    { kind: 'explain', id: 'not-yaku', text: text.dora.notYaku },
    { kind: 'dora', id: 'q-3m', indicator: '3m', choices: '3m4m5m', claim: '4m' },
    { kind: 'dora', id: 'q-9s', indicator: '9s', choices: '8s9s1s', claim: '1s' },
    { kind: 'dora', id: 'q-north', indicator: '4z', choices: '1z3z4z', claim: '1z' },
    { kind: 'dora', id: 'q-chun', indicator: '7z', choices: '5z6z7z', claim: '5z' },
  ],
}
