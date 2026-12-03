import type { ButtonLabels } from './tutorialScreenKo'

/**
 * 1단계에서 대국 화면에 처음 나오는 것(울기·선언 타이밍·역 맛보기·도라) 문구.
 * 버튼 이름은 실제 대국 화면과 같아야 하므로 ko.action 문구를 받아 끼워 넣는다.
 */
export const playLessons = {
  calls: {
    title: '울기 — 치·퐁·깡',
    summary: '방금 버린 패를 가져와 몸통 만들기',
    intro: '다른 사람이 방금 버린 패를 가져와 몸통을 만드는 것을 울기(鳴き)라고 해요. 예전에 버려진 패는 가져올 수 없어요.',
    chi: (b: ButtonLabels) =>
      `「${b.chi}」: 내 손의 이어지는 2장과 버린 패로 슌쯔를 만들어요. 상가(上家), 곧 내 왼쪽 사람이 버린 패로만 할 수 있어요.`,
    pon: (b: ButtonLabels) => `「${b.pon}」: 내 손의 같은 패 2장과 버린 패로 커쯔를 만들어요. 누가 버린 패든 할 수 있어요.`,
    kan: (b: ButtonLabels) =>
      `「${b.kan}」: 내 손의 같은 패 3장과 버린 패로 4장을 모아요. 누가 버린 패든 할 수 있어요. 4장이 되니 패를 한 장 더 가져와요.`,
    choice: (b: ButtonLabels) => `울지 말지는 내가 정해요. 울고 싶지 않으면 「${b.pass}」를 눌러요.`,
    menzen:
      '울지 않은 손을 멘젠(門前)이라고 해요. 한 번이라도 울면 멘젠이 깨지고, 리치(立直)·멘젠쯔모(門前清自摸和)·핑후(平和) 같은 역을 쓸 수 없게 돼요.',
  },
  timing: {
    title: '론·쯔모는 그 순간에',
    summary: '나중에 외칠 수 없어요',
    ron: (b: ButtonLabels) =>
      `론은 나중에 외치는 게 아니에요. 남이 버린 패로 내 손이 완성되는 바로 그 순간 「${b.ron}」 버튼이 나와요. 「${b.pass}」를 누르면 그 기회는 사라져요.`,
    tsumo: (b: ButtonLabels) => `쯔모도 그 순간에 해요. 완성되는 패를 뽑으면, 버리기 전에 「${b.tsumo}」 버튼이 나와요.`,
    priority: (b: ButtonLabels) =>
      `한 패에 여러 사람이 선언하면 「${b.ron}」이 가장 먼저, 그다음 「${b.pon}」·「${b.kan}」, 「${b.chi}」는 마지막이에요.`,
  },
  yakuTeaser: {
    title: '역(役) 맛보기',
    summary: '완성 모양만으로는 부족해요',
    intro: '몸통 4개 + 머리 1개 모양만으로는 화료할 수 없어요. 역(役)이 하나 이상 있어야 해요. 역은 2단계에서 자세히 배워요.',
    riichi: (b: ButtonLabels) =>
      `처음에는 리치(立直)가 가장 쉬워요. 울지 않고 텐파이하면 「${b.riichi}」 버튼이 나와요. 리치를 걸면 그것이 역이 돼요.`,
  },
  dora: {
    title: '도라(ドラ)',
    summary: '표시패의 다음 패가 보너스',
    intro: '가운데 판의 도라 표시패(ドラ表示牌) 바로 다음 패가 도라예요. 화료한 손에 도라가 1장 있을 때마다 1판(飜)이 더해져요.',
    number: '숫자패는 다음 숫자가 도라예요. 3만이 보이면 4만, 9는 다시 1로 돌아가요.',
    wind: '바람패는 동(東)→남(南)→서(西)→북(北)→동(東) 순서예요.',
    dragon: '삼원패는 백(白)→발(發)→중(中)→백(白) 순서예요.',
    notYaku: '도라는 역이 아니에요. 도라만 있고 역이 없으면 화료할 수 없어요.',
    is: (name: string) => `도라: ${name}`,
  },
}

export const playUi = {
  doraPrompt: '이 도라 표시패라면 도라는 어느 패일까요?',
  indicator: '도라 표시패',
  doraWhy: (indicator: string, dora: string) => `표시패가 ${indicator}이면 그다음 패인 ${dora}이 도라예요.`,
  priorityPrompt: '한 패를 두고 세 사람이 각각 다른 선언을 했어요. 누가 먼저일까요?',
  priorityWhy: (b: ButtonLabels) => `「${b.ron}」이 가장 먼저예요. 그다음 「${b.pon}」, 「${b.chi}」 순서예요.`,
  callPrompt: (call: string) => `이 패로 ${call} 할 수 있을까요?`,
  callName: { chi: '치(吃)', pon: '퐁(碰)', kan: '깡(槓)' },
  callFrom: {
    left: '상가(上家, 왼쪽 사람)가 버린 패',
    across: '대면(対面, 맞은편 사람)이 버린 패',
    right: '하가(下家, 오른쪽 사람)가 버린 패',
  },
  can: '할 수 있어요',
  cannot: '할 수 없어요',
  callWhy: {
    ok: '할 수 있어요.',
    chiOnlyFromLeft: '치는 상가(上家, 왼쪽 사람)가 버린 패로만 할 수 있어요.',
    noRun: '손의 2장과 이 패로 이어지는 3장(슌쯔)을 만들 수 없어요. 자패는 슌쯔가 되지 않아요.',
    needPair: '퐁은 손에 같은 패가 2장 있어야 해요.',
    needTriplet: '깡은 손에 같은 패가 3장 있어야 해요.',
  },
}
