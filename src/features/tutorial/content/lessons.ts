import { COPIES_PER_KIND, FIRST_HONOR, KIND_COUNT, KINDS_PER_SUIT, MAX_BLOCKS, SUIT_FIRSTS } from '../../../engine/hand/counts'
import { HAND_SIZE } from '../../../engine/game/roundSetup'
import { ko } from '../../../shared/i18n/ko'
import { callsLesson, doraLesson, timingLesson, yakuTeaserLesson } from './playLessons'
import { screenLesson } from './screenLesson'
import type { Lesson } from './types'

const text = ko.tutorial.lessons
const BLOCK_SIZE = 3
const PAIR_SIZE = 2

const tiles: Lesson = {
  id: 'tiles',
  title: text.tiles.title,
  summary: text.tiles.summary,
  pages: [
    { kind: 'explain', id: 'intro', text: text.tiles.intro(KIND_COUNT, COPIES_PER_KIND, KIND_COUNT * COPIES_PER_KIND) },
    { kind: 'explain', id: 'man', text: text.tiles.man, example: { tiles: '123456789m', claim: { type: 'tiles' } } },
    { kind: 'explain', id: 'pin', text: text.tiles.pin, example: { tiles: '123456789p', claim: { type: 'tiles' } } },
    { kind: 'explain', id: 'sou', text: text.tiles.sou, example: { tiles: '123456789s', claim: { type: 'tiles' } } },
    { kind: 'explain', id: 'honors', text: text.tiles.honors, example: { tiles: '1234567z', claim: { type: 'tiles' } } },
    {
      kind: 'explain',
      id: 'total',
      text: text.tiles.total(SUIT_FIRSTS.length, KINDS_PER_SUIT, KIND_COUNT - FIRST_HONOR, KIND_COUNT),
    },
    { kind: 'nameTile', id: 'q-5p', tile: '5p', choices: '5m5p5s' },
    { kind: 'nameTile', id: 'q-7s', tile: '7s', choices: '7m1s7s' },
    { kind: 'nameTile', id: 'q-9m', tile: '9m', choices: '6m9m9p' },
    { kind: 'nameTile', id: 'q-2z', tile: '2z', choices: '1z2z3z' },
    { kind: 'nameTile', id: 'q-6z', tile: '6z', choices: '5z6z7z' },
  ],
}

const sets: Lesson = {
  id: 'sets',
  title: text.sets.title,
  summary: text.sets.summary,
  pages: [
    { kind: 'explain', id: 'intro', text: text.sets.intro },
    { kind: 'explain', id: 'shuntsu', text: text.sets.shuntsu, example: { tiles: '345p', claim: { type: 'set', set: 'shuntsu' } } },
    { kind: 'explain', id: 'koutsu', text: text.sets.koutsu, example: { tiles: '777s', claim: { type: 'set', set: 'koutsu' } } },
    { kind: 'explain', id: 'not-honor', text: text.sets.notSet, example: { tiles: '123z', claim: { type: 'set', set: 'none' } } },
    { kind: 'explain', id: 'not-suit', text: text.sets.notSet, example: { tiles: '34m5p', claim: { type: 'set', set: 'none' } } },
    { kind: 'explain', id: 'not-wrap', text: text.sets.notWrap, example: { tiles: '891m', claim: { type: 'set', set: 'none' } } },
    { kind: 'pickSet', id: 'q-koutsu', hand: '1357m555p9s', claimSets: ['555p'] },
    { kind: 'pickSet', id: 'q-shuntsu', hand: '14m2p678s5z', claimSets: ['678s'] },
    { kind: 'pickSet', id: 'q-mixed', hand: '34m5p789s11z', claimSets: ['789s'] },
  ],
}

const complete: Lesson = {
  id: 'complete',
  title: text.complete.title,
  summary: text.complete.summary,
  pages: [
    { kind: 'explain', id: 'pair', text: text.complete.pair, example: { tiles: '22p', claim: { type: 'tiles' } } },
    { kind: 'explain', id: 'intro', text: text.complete.intro(MAX_BLOCKS, MAX_BLOCKS * BLOCK_SIZE + PAIR_SIZE) },
    {
      kind: 'explain',
      id: 'example',
      text: text.complete.example,
      example: { tiles: '123m456p789s222z55m', claim: { type: 'complete' } },
    },
    { kind: 'complete', id: 'q-honor', hand: '234m567p345s22s777z', claimComplete: true },
    { kind: 'complete', id: 'q-broken', hand: '124m456p789s11122z', claimComplete: false, why: text.complete.whyBrokenRun },
    { kind: 'complete', id: 'q-double', hand: '112233m456p99s777z', claimComplete: true },
    { kind: 'complete', id: 'q-pairs', hand: '123m456p789s11223z', claimComplete: false, why: text.complete.whyTwoPairs },
  ],
}

const tenpai: Lesson = {
  id: 'tenpai',
  title: text.tenpai.title,
  summary: text.tenpai.summary,
  pages: [
    { kind: 'explain', id: 'intro', text: text.tenpai.intro },
    {
      kind: 'explain',
      id: 'example',
      text: text.tenpai.example,
      example: { tiles: '23m456p789s111z55p', claim: { type: 'waits', waits: '14m' } },
    },
    { kind: 'explain', id: 'many', text: text.tenpai.many },
    { kind: 'waits', id: 'q-ryanmen', hand: '45m123p678s99s222z', choices: '123456789m', claimWaits: '36m', why: text.tenpai.whyRyanmen },
    { kind: 'waits', id: 'q-kanchan', hand: '13p456m789s55s333z', choices: '123456789p', claimWaits: '2p', why: text.tenpai.whyKanchan },
    { kind: 'waits', id: 'q-shanpon', hand: '22m55p123456789s', choices: '12345m12345p', claimWaits: '2m5p', why: text.tenpai.whyShanpon },
    { kind: 'waits', id: 'q-tanki', hand: '123m456p789s111z7z', choices: '1234567z', claimWaits: '7z', why: text.tenpai.whyTanki },
    { kind: 'waits', id: 'q-nobetan', hand: '2345m678p111s999s', choices: '123456789m', claimWaits: '25m', why: text.tenpai.whyNobetan },
  ],
}

// 역 없는 화료를 가르치지 않으려고 모두 중장패(2~8)만 쓴 멘젠 손이다(탕야오가 붙는다). 시험이 확인한다.
const winTypes: Lesson = {
  id: 'winTypes',
  title: text.winTypes.title,
  summary: text.winTypes.summary,
  pages: [
    { kind: 'explain', id: 'intro', text: text.winTypes.intro },
    { kind: 'explain', id: 'tsumo', text: text.winTypes.tsumo },
    { kind: 'explain', id: 'ron', text: text.winTypes.ron },
    { kind: 'explain', id: 'yaku', text: text.winTypes.yakuNote },
    { kind: 'winType', id: 'q-tsumo', hand: '234567m345p678s5s', winTile: '5s', source: 'draw', claim: 'tsumo' },
    { kind: 'winType', id: 'q-ron', hand: '23m456p678s345s88p', winTile: '4m', source: 'discard', claim: 'ron' },
    { kind: 'winType', id: 'q-tsumo2', hand: '22m34m345p567s678s', winTile: '5m', source: 'draw', claim: 'tsumo' },
    { kind: 'winType', id: 'q-ron2', hand: '345m66p22m234567s', winTile: '6p', source: 'discard', claim: 'ron' },
  ],
}

const flow: Lesson = {
  id: 'flow',
  title: text.flow.title,
  summary: text.flow.summary,
  pages: [
    { kind: 'explain', id: 'intro', text: text.flow.intro(HAND_SIZE) },
    { kind: 'explain', id: 'turn', text: text.flow.turn(HAND_SIZE) },
    { kind: 'explain', id: 'order', text: text.flow.order },
    { kind: 'explain', id: 'end', text: text.flow.end },
    { kind: 'handCount', id: 'q-after-draw', moment: 'afterDraw', choices: [12, 13, 14], claim: 14 },
    { kind: 'handCount', id: 'q-after-discard', moment: 'afterDiscard', choices: [12, 13, 14], claim: 13 },
    { kind: 'nextTurn', id: 'q-next', claim: 'right' },
  ],
}

export const LEVEL1_LESSONS: readonly Lesson[] = [
  tiles,
  sets,
  complete,
  tenpai,
  winTypes,
  flow,
  callsLesson,
  timingLesson,
  yakuTeaserLesson,
  doraLesson,
  screenLesson,
]
