import type { TileKind } from '../../../../engine/tiles/tile'
import { suitOf } from '../../../../engine/tiles/tile'
import { ko } from '../../../../shared/i18n/ko'
import type { CompleteQuestion, NameTileQuestion, PickSetQuestion, WaitsQuestion, WinTypeQuestion } from '../../content/types'
import { blockKinds, completeDecomposition, onlyKind, setClaimOf, setsInHand, waitsOf, winTypeOf } from '../../model/judge'
import { DecompositionView } from '../parts/DecompositionView'
import { KindRow } from '../parts/TileRow'
import styles from '../Tutorial.module.css'

// 풀이에 나오는 정답(몸통·나눈 모양·대기패)은 콘텐츠의 주장이 아니라 엔진이 지금 구한 값이다.

const t = ko.tutorial

export function NameTileResult({ question }: { question: NameTileQuestion }) {
  const kind = onlyKind(question.tile)
  return (
    <>
      <p>{t.tileIs(ko.tile(kind))}</p>
      <p>{t.suitHint[suitOf(kind)]}</p>
    </>
  )
}

const PICKED_TEXT = { shuntsu: t.pickedShuntsu, koutsu: t.pickedKoutsu, none: t.pickedNone } as const

export function PickSetResult({ question, picked }: { question: PickSetQuestion; picked: readonly TileKind[] }) {
  return (
    <>
      <p>{PICKED_TEXT[setClaimOf(picked)]}</p>
      <p>{t.setsInHand}</p>
      <ul className={styles.groups}>
        {setsInHand(question.hand).map((block) => (
          <li key={`${block.type}${block.first}`} className={styles.group}>
            <KindRow kinds={blockKinds(block)} size="sm" />
            <span className={styles.groupLabel}>{t.block[block.type]}</span>
          </li>
        ))}
      </ul>
    </>
  )
}

export function CompleteResult({ question }: { question: CompleteQuestion }) {
  const decomposition = completeDecomposition(question.hand)
  if (decomposition === null) {
    return (
      <>
        <p>{t.isNotComplete}</p>
        {question.why !== undefined && <p>{question.why}</p>}
      </>
    )
  }
  return (
    <>
      <p>{t.isComplete}</p>
      <DecompositionView decomposition={decomposition} />
    </>
  )
}

export function WaitsResult({ question }: { question: WaitsQuestion }) {
  const waits = waitsOf(question.hand)
  return (
    <>
      <p>{t.waitsList(waits.map((kind) => ko.tile(kind)).join(', '))}</p>
      <KindRow kinds={waits} size="sm" />
      <p>{question.why}</p>
    </>
  )
}

export function WinTypeResult({ question }: { question: WinTypeQuestion }) {
  return <p>{t.winTypeWhy[winTypeOf(question.source)]}</p>
}
