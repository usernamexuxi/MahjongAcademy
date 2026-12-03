/**
 * 1단계 레슨 7 「화면 보는 법」 문구. 버튼 이름은 실제 대국 화면과 똑같아야 하므로 여기 적지 않고
 * ko.action·ko.result 의 문구를 받아 끼워 넣는다.
 */

export interface ButtonLabels {
  chi: string
  pon: string
  kan: string
  ron: string
  tsumo: string
  riichi: string
  pass: string
  nextRound: string
}

export const screenLesson = {
  title: '화면 보는 법',
  summary: '대국 화면의 자리·버튼 쓰는 법',
  layout: '대국 화면이에요. 내 손패는 맨 아래, 왼쪽은 상가(上家), 위는 대면(対面), 오른쪽은 하가(下家)예요. 내가 버린 패(버림패, 河)는 내 앞에 놓여요.',
  center: '가운데 판에는 지금 몇 국(局)인지, 본장(本場)·공탁(供託), 남은 패 수, 도라 표시패(ドラ表示牌), 네 사람의 점수가 나와요.',
  discard: '내 차례가 오면 패를 1장 뽑아요. 손패에서 버릴 패를 누르면 그 패가 버려져요.',
  calls: (b: ButtonLabels) =>
    `남이 버린 패는 마음대로 가져올 수 없어요. 내가 쓸 수 있는 패가 나왔을 때만 화면 아래에 버튼(「${b.chi}」「${b.pon}」「${b.kan}」「${b.ron}」과 「${b.pass}」)이 나오고, 게임이 내 선택을 기다려요. 버튼이 안 나오면 가져올 수 없는 패예요.`,
  callRules: (b: ButtonLabels) =>
    `「${b.pon}」은 손에 같은 패가 2장 있으면, 누가 버린 패든 할 수 있어요. 「${b.chi}」는 상가(上家, 왼쪽 사람)가 버린 패로만, 슌쯔가 될 때 할 수 있어요. 「${b.kan}」은 손에 같은 패가 3장 있어야 해요.`,
  pass: (b: ButtonLabels) => `울고 싶지 않으면 「${b.pass}」를 눌러요. 그러면 게임이 다음 사람으로 넘어가요.`,
  ronNow: (b: ButtonLabels) =>
    `론은 나중에 외치는 게 아니에요. 남이 버린 패로 내 손이 완성되는 바로 그 순간 「${b.ron}」 버튼이 나와요. 「${b.pass}」를 누르면 그 기회는 사라져요.`,
  tsumoNow: (b: ButtonLabels) => `쯔모도 그 순간에 해요. 완성되는 패를 뽑으면, 버리기 전에 「${b.tsumo}」 버튼이 나와요.`,
  riichi: (b: ButtonLabels) =>
    `텐파이하면 「${b.riichi}」 버튼이 나와요. 누르고 버릴 패를 고르면 리치가 돼요. 리치 뒤에는 뽑은 패가 자동으로 버려져요(쯔모처럼 고를 것이 있을 때는 기다려요).`,
  end: (b: ButtonLabels) =>
    `한 판이 끝나면 창이 떠서 역(役)·판(飜)·부(符)·점수를 보여 줘요. 「${b.nextRound}」을 누르면 다음 판으로 가요.`,
  mapLabel: '대국 화면 그림',
  myHand: '내 손패',
  myPond: '내 버림패(河)',
  pondOf: (seat: string) => `${seat}의 버림패`,
  centerPanel: {
    title: '가운데 판',
    score: '점수',
  },
  actionBar: '버튼 자리(쓸 수 있을 때만 나와요)',
  prompts: {
    declineCall: '상가가 버린 패로 퐁을 할 수 있어서 버튼이 나왔어요. 퐁 하고 싶지 않으면 어느 버튼을 누를까요?',
    winOnDiscard: '대면이 버린 패로 내 손이 완성됐어요. 지금 누를 버튼은 무엇일까요?',
    winOnDraw: '내가 뽑은 패로 손이 완성됐어요. 버리기 전에 누를 버튼은 무엇일까요?',
  },
  why: {
    declineCall: (b: ButtonLabels) => `「${b.pass}」를 누르면 울지 않고 넘어가요.`,
    winOnDiscard: (b: ButtonLabels) => `바로 「${b.ron}」을 눌러요. 「${b.pass}」를 누르면 그 패로는 더 이상 론할 수 없어요.`,
    winOnDraw: (b: ButtonLabels) => `내가 뽑은 패로 완성했으니 「${b.tsumo}」예요. 패를 버리고 나면 늦어요.`,
  },
}
