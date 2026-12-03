import { readFileSync } from 'node:fs'
import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, test } from 'vitest'
import { YAKU_REGISTRY } from '../../../src/engine/yaku/registry'
import { DrillsScreen } from '../../../src/features/drills'
import { EFFICIENCY_PROBLEMS } from '../../../src/features/drills/content/efficiencyProblems'
import { SCORING_PROBLEMS } from '../../../src/features/drills/content/scoringProblems'
import { DANGER_PROBLEMS } from '../../../src/features/drills/content/dangerProblems'
import { analyzeDanger, dangerScene } from '../../../src/features/drills/model/dangerDrill'
import { DangerTable } from '../../../src/features/drills/ui/DangerTable'
import { analyzeDiscards } from '../../../src/features/drills/model/efficiency'
import { payoutOf } from '../../../src/features/drills/model/payout'
import { breakdownOf } from '../../../src/features/drills/model/scoreBreakdown'
import { EMPTY_SCORE, recordAnswer } from '../../../src/features/drills/model/sessionScore'
import { isDealer, sceneScore } from '../../../src/features/drills/model/winScene'
import { yakuGroups } from '../../../src/features/drills/model/yakuDictionary'
import { DrillBody } from '../../../src/features/drills/ui/DrillsScreen'
import { EfficiencyTable } from '../../../src/features/drills/ui/EfficiencyTable'
import { ScoreBreakdownView } from '../../../src/features/drills/ui/ScoreBreakdownView'
import { ko } from '../../../src/shared/i18n/ko'

const noop = () => undefined
const t = ko.drills
const first = <T,>(items: readonly T[]): T => {
  const item = items[0]
  if (item === undefined) throw new Error('콘텐츠가 비었습니다')
  return item
}

describe('DrillsScreen 목록', () => {
  test('받은 문제집만 이름·설명과 함께 보여 주고, 단계 선택으로 돌아가는 버튼을 둔다', () => {
    const html = renderToStaticMarkup(<DrillsScreen kinds={['efficiency', 'scoring', 'yaku']} onBack={noop} />)
    for (const kind of ['efficiency', 'scoring', 'yaku'] as const) {
      expect(html).toContain(t.menu[kind].name)
      expect(html).toContain(t.menu[kind].text)
    }
    expect(html).not.toContain(t.menu.danger.name)
    expect(html).toContain(`>${t.backToLevels}<`)
  })

  test('문제집이 하나뿐이면 목록 없이 바로 그 문제집을 열고, 돌아가기는 단계 선택으로 간다', () => {
    const html = renderToStaticMarkup(<DrillsScreen kinds={['danger']} onBack={noop} />)
    expect(html).toContain(t.menu.danger.name)
    expect(html).not.toContain(t.menu.danger.text)
    expect(html).not.toContain(`>${t.open}<`)
    expect(html).toContain(`>${t.backToLevels}<`)
    expect(html).not.toContain(`>${t.backToMenu}<`)
  })
})

describe('각 문제집 첫 화면', () => {
  test('무엇을 버릴까: 첫 고정 문제의 14장이 버튼으로 나오고, 다음 문제는 답하기 전엔 없다', () => {
    const html = renderToStaticMarkup(<DrillBody kind="efficiency" onAnswered={noop} />)
    expect(html).toContain(t.efficiency.prompt)
    expect(html.split('aria-pressed="false"').length - 1).toBe(14)
    expect(html).toContain(t.problemOf(1, EFFICIENCY_PROBLEMS.length))
    expect(html).toContain(`>${t.newProblem}<`)
    expect(html).not.toContain(`>${t.next}<`)
  })

  test('점수 계산: 보기 4개와 상황(친/자, 쯔모/론, 도라 표시패)을 보여 준다', () => {
    const html = renderToStaticMarkup(<DrillBody kind="scoring" onAnswered={noop} />)
    expect(html).toContain(t.scoring.prompt)
    expect(html.split('aria-pressed="false"').length - 1).toBe(4)
    expect(html).toContain(t.scoring.doraIndicator)
    expect(html).toContain(t.scoring.winTile)
  })

  test('위험패 고르기: 리치한 사람의 버림패(선언패는 눕힘)·도라 표시패와 내 14장 버튼을 보여 준다', () => {
    const html = renderToStaticMarkup(<DrillBody kind="danger" onAnswered={noop} />)
    expect(html).toContain(t.danger.prompt)
    expect(html).toContain(t.danger.riichiPond)
    expect(html).toContain(t.danger.doraIndicator)
    expect(html.split('aria-pressed="false"').length - 1).toBe(14)
    expect(html).toContain(t.problemOf(1, DANGER_PROBLEMS.length))
    expect(html).not.toContain(`>${t.next}<`)
  })

  test('역 사전: 엔진이 아는 역 이름과 조건을 모두 보여 준다', () => {
    const html = renderToStaticMarkup(<DrillBody kind="yaku" onAnswered={noop} />)
    for (const def of YAKU_REGISTRY) {
      expect(html).toContain(ko.yaku[def.id])
      expect(html).toContain(ko.drills.yakuConditions[def.id])
    }
  })
})

describe('풀이', () => {
  test('버림패 풀이 표는 후보마다 한 줄, 정답 줄에 표시를 붙인다', () => {
    const analysis = analyzeDiscards(first(EFFICIENCY_PROBLEMS).hand)
    const html = renderToStaticMarkup(<EfficiencyTable analysis={analysis} />)
    expect(html.split('<tr').length - 1).toBe(analysis.options.length + 1)
    expect(html.split(t.efficiency.bestMark).length - 1).toBe(analysis.best.length)
  })

  test('위험패 풀이 표는 후보마다 위험 단계와 근거를 적고, 가장 안전한 줄에 표시를 붙인다', () => {
    const analysis = analyzeDanger(dangerScene(first(DANGER_PROBLEMS)))
    const html = renderToStaticMarkup(<DangerTable analysis={analysis} />)
    expect(html.split('<tr').length - 1).toBe(analysis.options.length + 1)
    expect(html.split(t.danger.bestMark).length - 1).toBe(analysis.safest.length)
    for (const option of analysis.options) expect(html).toContain(ko.defense.tiers[option.tier])
    expect(html).toContain(ko.defense.reasons.genbutsu(ko.teach.subjects[2]))
  })

  test('위험패 풀이 표의 「버린 패」·위험도 칸은 줄바꿈하지 않고 근거 칸만 줄바꿈한다', () => {
    const html = renderToStaticMarkup(<DangerTable analysis={analyzeDanger(dangerScene(first(DANGER_PROBLEMS)))} />)
    const header = /<thead>.*<\/thead>/.exec(html)?.[0]
    if (header === undefined) throw new Error('머리줄이 없습니다')
    expect(header.split('fitColumn').length - 1).toBe(2)
    const css = readFileSync(new URL('../../../src/features/drills/ui/Drills.module.css', import.meta.url), 'utf8')
    expect(/\.fitColumn\s*\{[^}]*white-space:\s*nowrap/.test(css)).toBe(true)
  })

  test('점수 풀이는 역·부·점수 줄·지불 몫을 보여 준다', () => {
    const { scene } = first(SCORING_PROBLEMS)
    const score = sceneScore(scene)
    if (score === null) throw new Error('역 없는 장면')
    const payout = payoutOf(score.base, { dealer: isDealer(scene), tsumo: scene.tsumo })
    const breakdown = breakdownOf(score, payout)
    const html = renderToStaticMarkup(<ScoreBreakdownView breakdown={breakdown} />)
    for (const yaku of score.yaku) expect(html).toContain(ko.yaku[yaku.id])
    expect(html).toContain(breakdown.pointsLine)
    expect(html).toContain(breakdown.payLine)
    expect(breakdown.pointsLine).toContain(`${payout.total}점`)
  })

  test('쯔모 지불 몫: 자가 쯔모하면 친 몫과 자 몫을 나눠 적는다', () => {
    expect(breakdownOf(scoreOf('pinfuTsumo'), payoutOf(scoreOf('pinfuTsumo').base, { dealer: false, tsumo: true })).payLine).toBe(
      t.scoring.payChildTsumo(1300, 700),
    )
  })

  test('5판 이상이면 부 내역 대신 부와 상관없다는 말을 쓴다', () => {
    const score = scoreOf('redFiveHaneman')
    expect(breakdownOf(score, payoutOf(score.base, { dealer: false, tsumo: true })).fu).toBeNull()
  })
})

describe('역 사전 묶음과 정답 수', () => {
  test('엔진 역이 하나도 빠지거나 겹치지 않고, 역만 묶음이 맨 끝이다', () => {
    const groups = yakuGroups()
    const ids = groups.flatMap((group) => group.entries.map((entry) => entry.id))
    expect([...ids].sort()).toEqual(YAKU_REGISTRY.map((def) => def.id).sort())
    expect(groups.at(-1)?.title).toBe(t.yaku.yakumanGroup)
  })

  test('정답 수는 문제집마다 따로, 맞히면 맞힌 수와 푼 수가 함께 는다', () => {
    const after = recordAnswer(recordAnswer(EMPTY_SCORE, 'efficiency', true), 'efficiency', false)
    expect(after.efficiency).toEqual({ correct: 1, solved: 2 })
    expect(after.scoring).toEqual({ correct: 0, solved: 0 })
  })
})

function scoreOf(id: string) {
  const problem = SCORING_PROBLEMS.find((candidate) => candidate.id === id)
  if (problem === undefined) throw new Error(`문제 ${id} 가 없습니다`)
  const score = sceneScore(problem.scene)
  if (score === null) throw new Error('역 없는 장면')
  return score
}
