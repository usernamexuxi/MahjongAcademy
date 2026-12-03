import { readFileSync } from 'node:fs'
import { describe, expect, test } from 'vitest'

const read = (path: string) => readFileSync(new URL(path, import.meta.url), 'utf8')

function tokenValue(css: string, name: string): number {
  const match = new RegExp(name + String.raw`:\s*(\d+)`).exec(css)
  if (match?.[1] === undefined) throw new Error(`${name} 토큰이 없습니다`)
  return Number(match[1])
}

describe('복기 겹창의 층', () => {
  test('복기 겹창은 국 결과 창 토큰보다 높은 층 토큰을 쓴다', () => {
    const tokens = read('../../../src/styles/tokens.css')
    const overlay = /\.overlay\s*\{[^}]*\}/.exec(read('../../../src/features/review/ui/Review.module.css'))?.[0] ?? ''
    expect(overlay).toContain('z-index: var(--z-review)')
    expect(tokenValue(tokens, '--z-review')).toBeGreaterThan(tokenValue(tokens, '--z-dialog'))
  })
})
