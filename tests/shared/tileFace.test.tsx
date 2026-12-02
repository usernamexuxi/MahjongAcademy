import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import { ko } from '../../src/shared/i18n/ko'
import { TileFace } from '../../src/shared/ui/tile/TileFace'

const ALL_KINDS = Array.from({ length: 34 }, (_, kind) => kind)

describe('TileFace', () => {
  it('34종 모두 패 이름을 aria-label 로 가진 그림으로 그려진다', () => {
    for (const kind of ALL_KINDS) {
      const html = renderToStaticMarkup(<TileFace kind={kind} />)
      expect(html).toContain('role="img"')
      expect(html).toContain(`aria-label="${ko.tile(kind)}"`)
    }
  })

  it('수패는 무늬를, 백을 뺀 자패는 한자를 그린다', () => {
    expect(renderToStaticMarkup(<TileFace kind={9} />)).toContain('<circle')
    expect(renderToStaticMarkup(<TileFace kind={19} />)).toContain('<rect')
    expect(renderToStaticMarkup(<TileFace kind={0} />)).toContain('萬')
    expect(renderToStaticMarkup(<TileFace kind={32} />)).toContain('發')
  })

  it('뒷면은 무늬 없이 뒷면이라는 이름만 가진다', () => {
    const html = renderToStaticMarkup(<TileFace kind={0} facedown />)
    expect(html).toContain(`aria-label="${ko.tileBack}"`)
    expect(html).not.toContain('萬')
  })

  it('눕힌 패는 좌표계의 가로세로가 바뀐다', () => {
    expect(renderToStaticMarkup(<TileFace kind={0} />)).toContain('viewBox="0 0 64 88"')
    expect(renderToStaticMarkup(<TileFace kind={0} rotated />)).toContain('viewBox="0 0 88 64"')
  })

  it('빨간 5와 일반 5는 무늬 색 클래스가 다르다', () => {
    const plain = renderToStaticMarkup(<TileFace kind={13} />)
    const red = renderToStaticMarkup(<TileFace kind={13} red />)
    expect(red).not.toBe(plain)
  })
})
