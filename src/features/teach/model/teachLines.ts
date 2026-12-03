import { numberOf, suitOf, type TileKind } from '../../../engine/tiles/tile'
import { ko } from '../../../shared/i18n/ko'
import type { CallEvent } from '../../../shared/lib/callEvents'
import type { CoachAdvice } from './coach'
import type { CallOption, FuritenCause, NoYakuReason, TeachNote, WaitOutlook } from './types'

const t = ko.teach

function names(kinds: readonly TileKind[]): string {
  return kinds.map((kind) => ko.tile(kind)).join('·')
}

/** 슌쯔를 「3·4·5만」처럼 숫자를 이어 쓴다. 치로 만드는 몸통은 수패뿐이다. */
function runName(kinds: readonly TileKind[]): string {
  const sorted = [...kinds].sort((a, b) => a - b)
  const first = sorted[0]
  const suit = first === undefined ? 'z' : suitOf(first)
  if (suit === 'z') throw new Error('자패로는 슌쯔를 만들 수 없습니다')
  return `${sorted.map(numberOf).join('·')}${t.suits[suit]}`
}

function reasonLine(reason: NoYakuReason): string {
  switch (reason.type) {
    case 'yaochuBlocksTanyao':
      return t.noYaku.yaochu(names(reason.kinds))
    case 'openHand':
    case 'noRiichi':
    case 'ronNotTsumo':
    case 'notPinfu':
    case 'kuitanOff':
    case 'noYakuhai':
      return t.noYaku[reason.type]
  }
}

function furitenLine(tile: TileKind, cause: FuritenCause): string {
  if (cause.type === 'discarded') return t.furiten.discarded(ko.tile(tile), names(cause.kinds))
  return t.furiten[cause.type](ko.tile(tile))
}

function optionLine(option: CallOption): string {
  switch (option.type) {
    case 'chi':
      return t.option.chi(ko.table.seatNames[option.from], ko.tile(option.called), names(option.own), runName([...option.own, option.called]))
    case 'pon':
    case 'daiminkan':
      return t.option[option.type](ko.tile(option.called))
    case 'ankan':
    case 'kakan':
      return t.option[option.type](ko.tile(option.kind))
    default:
      return t.option[option.type]
  }
}

/** 경고 줄에 붙이는 짧은 버튼 이름. */
function optionName(option: CallOption): string {
  if (option.type === 'chi') return `${ko.action.chi} ${runName([...option.own, option.called])}`
  if (option.type === 'pon' || option.type === 'daiminkan') return `${ko.action[option.type]} ${ko.tile(option.called)}`
  return optionLine(option)
}

function waitLine(wait: WaitOutlook): string {
  const tile = ko.tile(wait.kind)
  if (wait.ron) return t.tenpai.both(tile)
  return wait.tsumo ? t.tenpai.tsumoOnly(tile) : t.tenpai.none(tile)
}

function tenpaiLines(note: Extract<TeachNote, { type: 'tenpai' }>): string[] {
  const lines = [t.tenpai.waits(names(note.waits.map((wait) => wait.kind))), ...note.waits.map(waitLine)]
  if (note.riichiHelps) lines.push(t.tenpai.riichiHelps)
  if (note.furiten.length > 0) lines.push(t.tenpai.furiten(names(note.furiten)))
  return lines
}

function subject(seat: number): string {
  const name = t.subjects[seat]
  if (name === undefined) throw new Error(`자리 번호가 범위를 벗어났습니다: ${seat}`)
  return name
}

function calledLine(event: CallEvent): string {
  const who = subject(event.seat)
  switch (event.type) {
    case 'chi':
    case 'pon':
    case 'daiminkan':
      return t.called[event.type](who, subject(event.from), ko.tile(event.tile))
    case 'ankan':
    case 'kakan':
      return t.called[event.type](who, ko.tile(event.tile))
    case 'riichi':
      return t.called.riichi(who)
  }
}

/** 들어오면 좋은 패는 많으면 앞의 몇 종만 적는다. 장수 합은 전부 센다. */
const INCOMING_SHOWN = 8

function coachReason(advice: CoachAdvice): string {
  return t.coach.reasons[advice.reason](ko.tile(advice.kind))
}

function coachLines(advice: CoachAdvice): string[] {
  const lines = [t.coach.recommend(ko.tile(advice.kind), coachReason(advice)), t.coach.status(advice.sets, advice.pairs, advice.shanten)]
  if (advice.incoming.length > 0) {
    const shown = names(advice.incoming.slice(0, INCOMING_SHOWN).map((entry) => entry.kind))
    const label = advice.incoming.length > INCOMING_SHOWN ? `${shown} ${t.coach.more}` : shown
    lines.push(t.coach.incoming(label, advice.incoming.reduce((sum, entry) => sum + entry.remaining, 0)))
  }
  return lines
}

/** 설명 하나를 화면에 적을 줄들로. 첫 줄이 요점이고 나머지는 이유다. */
export function teachLines(note: TeachNote): string[] {
  switch (note.type) {
    case 'noYaku': {
      const head = note.by === 'tsumo' ? t.noYaku.tsumo(ko.tile(note.tile)) : t.noYaku.ron(ko.tile(note.tile))
      return [head, ...note.reasons.map(reasonLine), note.open ? t.noYaku.tipOpen : t.noYaku.tipClosed]
    }
    case 'furiten':
      return [furitenLine(note.tile, note.cause)]
    case 'option':
      return [optionLine(note.option)]
    case 'callBreaksMenzen':
      return [t.callBreaksMenzen]
    case 'callLosesYaku':
      return [t.callLosesYaku(optionName(note.option))]
    case 'chiOnlyFromKami':
      return [t.chiOnlyFromKami(ko.tile(note.tile), ko.table.seatNames[note.seat])]
    case 'tenpai':
      return tenpaiLines(note)
    case 'riichi':
      return [t.riichi]
    case 'dora':
      return [t.dora]
    case 'called':
      return [calledLine(note.event)]
    case 'coach':
      return coachLines(note.advice)
    case 'coachDiffers':
      return [t.coach.differs(ko.tile(note.advice.kind), coachReason(note.advice))]
  }
}
