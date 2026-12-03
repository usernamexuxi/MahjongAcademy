import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, test } from 'vitest'
import { HomeScreen } from '../../../src/features/home'
import { ko } from '../../../src/shared/i18n/ko'

describe('자유 대국 설정 — AI 강도', () => {
  const html = renderToStaticMarkup(<HomeScreen onStart={() => undefined} onBack={() => undefined} />)

  test('AI 강도 라디오 묶음에 다섯 강도가 모두 있다', () => {
    expect(html).toContain(`>${ko.home.aiLevel}</legend>`)
    for (const label of Object.values(ko.home.aiLevels)) expect(html).toContain(`>${label}</label>`)
  })

  test('처음에는 보통이 골라져 있다', () => {
    expect(html).toMatch(/<input[^>]*checked=""[^>]*value="normal"/)
  })
})
