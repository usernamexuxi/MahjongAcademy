import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, test } from 'vitest'
import { parseTiles } from '../../../src/engine/tiles/notation'
import { HandView } from '../../../src/features/table/ui/HandView'
import { ko } from '../../../src/shared/i18n/ko'

const tiles = parseTiles('456m34p88p66s8s5z')
const drawn = tiles[tiles.length - 1] ?? null
const enabled = new Set(tiles.map((tile) => tile.id))
const noop = () => undefined

function render(grouped: boolean): string {
  return renderToStaticMarkup(<HandView hand={tiles} drawn={drawn} enabledIds={enabled} onDiscard={noop} grouped={grouped} />)
}

describe('HandView 묶어 보이기', () => {
  test('묶으면 몸통·머리 이름이 붙고, 버튼 수와 패 이름은 그대로다', () => {
    const html = render(true)
    expect(html).toContain(`>${ko.teach.handGroups.set}<`)
    expect(html).toContain(`>${ko.teach.handGroups.pair}<`)
    expect(html.split('<button').length - 1).toBe(tiles.length)
    for (const tile of tiles) expect(html).toContain(`aria-label="${ko.tile(tile.kind)}"`)
  })

  test('쯔모한 백은 묶음 밖 맨 끝에 따로 둔다', () => {
    const html = render(true)
    expect(html.lastIndexOf(`aria-label="${ko.tile(31)}"`)).toBeGreaterThan(html.lastIndexOf(ko.teach.handGroups.pair))
  })

  test('묶지 않으면 이름 없이 정렬만 한다', () => {
    expect(render(false)).not.toContain(`>${ko.teach.handGroups.set}<`)
  })
})

describe('HandView 위험패 표시', () => {
  const mark = { tier: 'low' as const, text: `${ko.defense.tiers.low} — ${ko.defense.reasons.kabe()}` }
  const html = renderToStaticMarkup(
    <HandView hand={tiles} drawn={drawn} enabledIds={enabled} onDiscard={noop} dangers={new Map([[tiles[0]?.kind ?? -1, mark]])} />,
  )

  test('표지가 붙은 패는 단계 표지와 근거를 함께 갖고, 읽기 이름에도 근거가 들어간다', () => {
    expect(html.split('data-tier="low"').length - 1).toBe(1)
    expect(html).toContain(`>${ko.defense.badges.low}<`)
    expect(html).toContain(`aria-label="${ko.defense.tileLabel(ko.tile(tiles[0]?.kind ?? -1), mark.text)}"`)
  })

  test('표지가 없으면 단계 표지를 그리지 않는다', () => {
    expect(render(false)).not.toContain('data-tier')
  })
})
