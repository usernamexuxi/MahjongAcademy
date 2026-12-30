import { describe, expect, test } from 'vitest'
import { fitScale } from '../../../src/features/table/model/useFitScale'

describe('fitScale — 판을 칸에 맞추는 비율', () => {
  test('칸이 넉넉하면 줄이지 않는다', () => {
    expect(fitScale({ width: 1000, height: 600 }, { width: 600, height: 300 })).toBe(1)
  })

  test('높이가 모자라면 높이에 맞춰 줄인다(폰 가로)', () => {
    expect(fitScale({ width: 600, height: 150 }, { width: 500, height: 300 })).toBe(0.5)
  })

  test('폭이 모자라면 폭에 맞춰 줄인다', () => {
    expect(fitScale({ width: 300, height: 600 }, { width: 600, height: 300 })).toBe(0.5)
  })

  test('너무 작아지면 하한에서 멈춘다', () => {
    expect(fitScale({ width: 100, height: 50 }, { width: 1000, height: 1000 })).toBe(0.4)
  })

  test('아직 그려지지 않아 크기가 0 이면 그대로 둔다', () => {
    expect(fitScale({ width: 0, height: 0 }, { width: 500, height: 300 })).toBe(1)
    expect(fitScale({ width: 500, height: 300 }, { width: 0, height: 0 })).toBe(1)
  })
})
