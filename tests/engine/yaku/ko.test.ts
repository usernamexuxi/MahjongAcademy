import { describe, expect, test } from 'vitest'
import { ko } from '../../../src/shared/i18n/ko'

describe('ko.yaku', () => {
  test('모든 역 이름이 비어 있지 않고 서로 다르다', () => {
    const names = Object.values(ko.yaku)
    expect(names.every((name) => name.trim().length > 0)).toBe(true)
    expect(new Set(names).size).toBe(names.length)
  })
})
