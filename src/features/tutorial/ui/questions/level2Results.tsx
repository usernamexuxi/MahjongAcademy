import { ko } from '../../../../shared/i18n/ko'
import type { CallQuestion, FuritenQuestion, WinCase } from '../../content/types'
import { callVerdict } from '../../model/callJudge'
import { discardedWaits } from '../../model/furitenJudge'
import { waitsOf } from '../../model/judge'
import { basicYakuOf } from '../../model/winJudge'
import { KindRow } from '../parts/TileRow'

// 풀이 문장은 콘텐츠의 주장이 아니라 엔진이 지금 구한 결과(울기 판정·역·대기패)로 고른다.

const t = ko.tutorial

export function CallResult({ question }: { question: CallQuestion }) {
  return <p>{t.callWhy[callVerdict(question)]}</p>
}

/** 엔진이 찾은 기본 역 목록. 없으면 「화료할 수 없음」. */
export function YakuResult({ scene }: { scene: WinCase }) {
  const yaku = basicYakuOf(scene)
  if (yaku.length === 0) return <p>{t.noYakuResult}</p>
  return (
    <>
      <p>{t.yakuList(yaku.map((id) => t.basicYaku[id]).join(', '))}</p>
      <p>{t.canWinYes}</p>
    </>
  )
}

export function FuritenResult({ question }: { question: FuritenQuestion }) {
  const waits = waitsOf(question.hand)
  const discarded = discardedWaits(question)
  return (
    <>
      <p>{t.waitsList(waits.map((kind) => ko.tile(kind)).join(', '))}</p>
      <KindRow kinds={waits} size="sm" />
      <p>{discarded.length === 0 ? t.furitenNo : t.furitenYes(discarded.map((kind) => ko.tile(kind)).join(', '))}</p>
    </>
  )
}
