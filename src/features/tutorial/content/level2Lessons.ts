import { ko } from '../../../shared/i18n/ko'
import type { Lesson } from './types'

const text = ko.tutorial.level2Lessons

// 울기·론 타이밍·역 맛보기는 1단계에서 배운다. 화료 장면은 기본 역 6개 밖의 역이 붙지 않게 골랐다. 정답은 엔진이 구하고, 시험이 주장과 대조한다.

const NO_YAKU_CLOSED = '123m456p79s234s55p'

const noYaku: Lesson = {
  id: 'noYaku',
  title: text.noYaku.title,
  summary: text.noYaku.summary,
  pages: [
    { kind: 'explain', id: 'intro', text: text.noYaku.intro },
    { kind: 'explain', id: 'what', text: text.noYaku.what },
    {
      kind: 'explain',
      id: 'example',
      text: text.noYaku.example,
      win: {
        scene: { hand: '56p789s234s99p', melds: [{ type: 'chi', tiles: '123m' }], winTile: '4p', tsumo: false, riichi: false },
        yaku: [],
      },
    },
    { kind: 'explain', id: 'tip', text: text.noYaku.tip },
    {
      kind: 'canWin',
      id: 'q-open',
      win: { hand: '456m78s345s99m', melds: [{ type: 'pon', tiles: '111p' }], winTile: '6s', tsumo: false, riichi: false },
      claimCanWin: false,
    },
    {
      kind: 'canWin',
      id: 'q-open-tanyao',
      win: { hand: '678m234s56s88p', melds: [{ type: 'chi', tiles: '345p' }], winTile: '7s', tsumo: false, riichi: false },
      claimCanWin: true,
    },
    { kind: 'canWin', id: 'q-tsumo', win: { hand: NO_YAKU_CLOSED, winTile: '8s', tsumo: true, riichi: false }, claimCanWin: true },
  ],
}

const basicYaku: Lesson = {
  id: 'basicYaku',
  title: text.basicYaku.title,
  summary: text.basicYaku.summary,
  pages: [
    { kind: 'explain', id: 'intro', text: text.basicYaku.intro },
    { kind: 'explain', id: 'riichi', text: text.basicYaku.riichi },
    { kind: 'explain', id: 'menzenTsumo', text: text.basicYaku.menzenTsumo },
    {
      kind: 'explain',
      id: 'tanyao',
      text: text.basicYaku.tanyao,
      win: { scene: { hand: '234m567p345s6s888p', winTile: '6s', tsumo: false, riichi: false }, yaku: ['tanyao'] },
    },
    { kind: 'explain', id: 'pinfu', text: text.basicYaku.pinfu },
    {
      kind: 'explain',
      id: 'yakuhai',
      text: text.basicYaku.yakuhai,
      win: {
        scene: { hand: '123m456p78s99s', melds: [{ type: 'pon', tiles: '777z' }], winTile: '6s', tsumo: false, riichi: false },
        yaku: ['yakuhai'],
      },
    },
    { kind: 'explain', id: 'iipeikou', text: text.basicYaku.iipeikou, example: { tiles: '234234m', claim: { type: 'tiles' } } },
    {
      kind: 'pickYaku',
      id: 'q-riichi-tsumo',
      win: { hand: '234567m345p78s55p', winTile: '6s', tsumo: true, riichi: true },
      claimYaku: ['riichi', 'menzenTsumo', 'tanyao', 'pinfu'],
    },
    {
      kind: 'pickYaku',
      id: 'q-open-tanyao',
      win: { hand: '234m456p34s88p', melds: [{ type: 'pon', tiles: '666s' }], winTile: '5s', tsumo: false, riichi: false },
      claimYaku: ['tanyao'],
    },
    {
      kind: 'pickYaku',
      id: 'q-chun',
      win: { hand: '123m789p45s777z11s', winTile: '6s', tsumo: false, riichi: false },
      claimYaku: ['yakuhai'],
    },
    {
      kind: 'pickYaku',
      id: 'q-iipeikou',
      win: { hand: '223344m567p34s88s', winTile: '5s', tsumo: false, riichi: true },
      claimYaku: ['riichi', 'tanyao', 'pinfu', 'iipeikou'],
    },
    {
      kind: 'pickYaku',
      id: 'q-open-tsumo',
      win: { hand: '123m456p789s5s', melds: [{ type: 'pon', tiles: '666z' }], winTile: '5s', tsumo: true, riichi: false },
      claimYaku: ['yakuhai'],
    },
  ],
}

const FURITEN_HAND = '234567m345p45s88p'

const furiten: Lesson = {
  id: 'furiten',
  title: text.furiten.title,
  summary: text.furiten.summary,
  pages: [
    { kind: 'explain', id: 'intro', text: text.furiten.intro },
    {
      kind: 'explain',
      id: 'example',
      text: text.furiten.example,
      example: { tiles: FURITEN_HAND, claim: { type: 'waits', waits: '36s' } },
    },
    { kind: 'explain', id: 'many', text: text.furiten.many },
    { kind: 'explain', id: 'tsumo', text: text.furiten.tsumo },
    { kind: 'furiten', id: 'q-discarded', hand: FURITEN_HAND, discards: '1m9p6s2z', winTile: '3s', claimCanRon: false },
    { kind: 'furiten', id: 'q-safe', hand: FURITEN_HAND, discards: '1m9p2s2z', winTile: '3s', claimCanRon: true },
    { kind: 'furiten', id: 'q-other-wait', hand: '2345m678p345s777s', discards: '9s1p5m', winTile: '2m', claimCanRon: false },
  ],
}

export const LEVEL2_LESSONS: readonly Lesson[] = [noYaku, basicYaku, furiten]
