import { parseKinds } from '../../../engine/tiles/notation'
import { ko } from '../../../shared/i18n/ko'
import type { Example, ExplainPage } from '../content/types'
import { doraFor } from '../model/doraJudge'
import { completeDecomposition, setClaimOf, waitsOf } from '../model/judge'
import { DecompositionView } from './parts/DecompositionView'
import { SeatMap } from './parts/SeatMap'
import { TableMap } from './parts/TableMap'
import { WinSceneView } from './parts/WinSceneView'
import { YakuResult } from './questions/level2Results'
import { KindRow, TileRow } from './parts/TileRow'
import styles from './Tutorial.module.css'

export function ExplainView({ page }: { page: ExplainPage }) {
  return (
    <>
      <p className={styles.explain}>{page.text}</p>
      {page.diagram === 'table' && <TableMap />}
      {page.diagram === 'seats' && <SeatMap />}
      {page.example !== undefined && <ExampleView example={page.example} />}
      {page.win !== undefined && (
        <div className={styles.example}>
          <WinSceneView scene={page.win.scene} />
          <YakuResult scene={page.win.scene} />
        </div>
      )}
    </>
  )
}

// 예시 옆에 붙는 판정(몸통 종류·나눈 모양·대기패·역)은 엔진이 지금 구한 값이다. 주장은 시험이 대조한다.
function ExampleView({ example }: { example: Example }) {
  const { claim } = example
  return (
    <div className={styles.example}>
      <TileRow notation={example.tiles} size="lg" />
      {claim.type === 'set' && <SetLabel notation={example.tiles} />}
      {claim.type === 'complete' && <CompleteExample notation={example.tiles} />}
      {claim.type === 'waits' && <WaitsExample notation={example.tiles} />}
      {claim.type === 'dora' && <DoraExample indicator={example.tiles} />}
    </div>
  )
}

function SetLabel({ notation }: { notation: string }) {
  const set = setClaimOf(parseKinds(notation))
  return <p className={styles.groupLabel}>{set === 'none' ? ko.tutorial.notSet : ko.tutorial.block[set]}</p>
}

function CompleteExample({ notation }: { notation: string }) {
  const decomposition = completeDecomposition(notation)
  if (decomposition === null) throw new Error(`완성 예시가 완성형이 아닙니다: ${notation}`)
  return <DecompositionView decomposition={decomposition} />
}

function WaitsExample({ notation }: { notation: string }) {
  const waits = waitsOf(notation)
  return (
    <>
      <p>{ko.tutorial.waitsList(waits.map((kind) => ko.tile(kind)).join(', '))}</p>
      <KindRow kinds={waits} />
    </>
  )
}

function DoraExample({ indicator }: { indicator: string }) {
  const dora = doraFor(indicator)
  return (
    <>
      <p>{ko.tutorial.lessons.dora.is(ko.tile(dora))}</p>
      <KindRow kinds={[dora]} />
    </>
  )
}
