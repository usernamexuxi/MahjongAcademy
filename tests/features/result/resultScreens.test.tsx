import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, test } from 'vitest'
import { finalStandings, startMatch, type MatchState } from '../../../src/engine/game/match'
import type { RoundState } from '../../../src/engine/game/types'
import { HomeScreen } from '../../../src/features/home'
import { DrawDialog, MatchEndScreen, WinDialog, type RoundEndControls } from '../../../src/features/result'
import { ko } from '../../../src/shared/i18n/ko'
import { act, ITTSU_WAIT_14P, NO_RED_RULES, NOTEN_A, NOTEN_B, NOTEN_C, NOTEN_D, playToEnd, startRound } from '../../engine/game/roundHelpers'

const CONTROLS: RoundEndControls = {
  step: 'nextRound',
  onProceed: () => undefined,
  onChooseStop: () => undefined,
  onShowStandings: () => undefined,
}

function matchWith(round: RoundState): MatchState {
  return { ...startMatch({ ...NO_RED_RULES, length: 'east' }, 1), dealer: round.dealer, round }
}

describe('WinDialog', () => {
  // 친(0)이 첫 쯔모 1p 로 화료한다(천화).
  const start = startRound({ hands: { 0: ITTSU_WAIT_14P, 1: NOTEN_B, 2: NOTEN_C, 3: NOTEN_D }, draws: '1p', rules: NO_RED_RULES })
  const ended = act(start, { seat: 0, type: 'tsumo' })
  const html = renderToStaticMarkup(<WinDialog match={matchWith(ended)} controls={CONTROLS} />)

  test('제목으로 이름 붙인 대화상자다', () => {
    expect(html).toMatch(/role="dialog"[^>]*aria-labelledby="([^"]+)"/)
    const id = /aria-labelledby="([^"]+)"/.exec(html)?.[1]
    expect(html).toContain(`id="${id}"`)
  })

  test('화료자·역·점수 한 줄·다음 국 버튼을 보여 준다', () => {
    expect(html).toContain(`${ko.table.seatNames[0]} ${ko.result.winBy.tsumo}`)
    if (ended.result?.type !== 'win') throw new Error('화료로 끝나지 않았습니다')
    const win = ended.result.wins[0]
    if (win === undefined) throw new Error('화료자가 없습니다')
    for (const yaku of win.score.yaku) expect(html).toContain(ko.yaku[yaku.id])
    expect(html).toContain(ko.result.winTile)
    expect(html).toContain(`→ ${ended.result.deltas[0]}점`)
    expect(html).toContain(`>${ko.result.nextRound}<`)
  })
})

describe('DrawDialog', () => {
  const ended = playToEnd(startRound({ hands: { 0: NOTEN_A, 1: NOTEN_B, 2: NOTEN_C, 3: NOTEN_D }, rules: NO_RED_RULES }))

  test('황패유국 제목과 네 자리 텐파이 여부, 점수 변화를 보여 준다', () => {
    const html = renderToStaticMarkup(<DrawDialog match={matchWith(ended)} controls={CONTROLS} />)
    expect(html).toContain(ko.result.outcome.exhaustive)
    expect(html.split(ko.result.noten).length - 1).toBe(4)
    expect(html).toContain(ko.result.scoreChanges)
  })

  test('이 국으로 대국이 끝나면 다음 국 대신 처음부터 최종 결과 버튼', () => {
    const html = renderToStaticMarkup(<DrawDialog match={matchWith(ended)} controls={{ ...CONTROLS, step: 'finished' }} />)
    expect(html).toContain(`>${ko.result.showStandings}<`)
    expect(html).not.toContain(`>${ko.result.nextRound}<`)
  })

  test('화료중지를 고를 때는 끝내기·계속 두 버튼', () => {
    const html = renderToStaticMarkup(
      <DrawDialog match={matchWith(ended)} controls={{ ...CONTROLS, step: 'agariyame' }} />,
    )
    expect(html).toContain(`>${ko.result.agariyameEnd}<`)
    expect(html).toContain(`>${ko.result.agariyameContinue}<`)
  })
})

describe('MatchEndScreen · HomeScreen', () => {
  test('순위·결과와 복기·홈으로 버튼', () => {
    const standings = finalStandings(startMatch({ ...NO_RED_RULES, length: 'east' }, 1))
    const html = renderToStaticMarkup(<MatchEndScreen standings={standings} onHome={() => undefined} onReview={() => undefined} />)
    expect(html).toContain(ko.matchEnd.rankLabel(1))
    expect(html).toContain(`>${ko.matchEnd.home}<`)
    expect(html).toContain(`>${ko.review.open}<`)
  })

  test('세 설정은 legend 가 붙은 라디오 묶음이고 시작·단계 선택으로 버튼이 있다', () => {
    const html = renderToStaticMarkup(<HomeScreen onStart={() => undefined} onBack={() => undefined} />)
    for (const legend of [ko.home.length, ko.home.redFives, ko.home.kuitan]) expect(html).toContain(`>${legend}</legend>`)
    expect(html).toContain('type="radio"')
    expect(html).toContain(`>${ko.home.start}<`)
    expect(html).toContain(`>${ko.home.backToLevels}<`)
  })
})

describe('국 결과 창의 복기 버튼', () => {
  const start = startRound({ hands: { 0: ITTSU_WAIT_14P, 1: NOTEN_B, 2: NOTEN_C, 3: NOTEN_D }, draws: '1p', rules: NO_RED_RULES })
  const ended = act(start, { seat: 0, type: 'tsumo' })

  test('복기를 열 수 있으면 「이 국 복기」 버튼이 나온다', () => {
    const html = renderToStaticMarkup(<WinDialog match={matchWith(ended)} controls={{ ...CONTROLS, onReview: () => undefined }} />)
    expect(html).toContain(`>${ko.review.openRound}<`)
  })

  test('열 수 없으면 버튼이 없다', () => {
    const html = renderToStaticMarkup(<WinDialog match={matchWith(ended)} controls={CONTROLS} />)
    expect(html).not.toContain(ko.review.openRound)
  })
})
