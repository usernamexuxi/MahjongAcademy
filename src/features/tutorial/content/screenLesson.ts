import { ko } from '../../../shared/i18n/ko'
import { BUTTON_LABELS } from './buttonLabels'
import type { Lesson } from './types'

const text = ko.tutorial.lessons.screen
const b = BUTTON_LABELS

export const screenLesson: Lesson = {
  id: 'screen',
  title: text.title,
  summary: text.summary,
  pages: [
    { kind: 'explain', id: 'layout', text: text.layout, diagram: 'table' },
    { kind: 'explain', id: 'center', text: text.center },
    { kind: 'explain', id: 'discard', text: text.discard },
    { kind: 'explain', id: 'buttons', text: text.buttons(b) },
    { kind: 'explain', id: 'riichi', text: text.riichi(b) },
    { kind: 'explain', id: 'end', text: text.end(b) },
    { kind: 'button', id: 'q-decline', scene: 'declineCall', choices: ['pon', 'pass', 'ron'], claim: 'pass' },
  ],
}
