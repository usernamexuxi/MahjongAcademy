const shantenText = (shanten: number) => (shanten <= 0 ? '텐파이(聴牌)' : `${shanten}샹텐(向聴)`)

export const review = {
  open: '복기(復棋)',
  openRound: '이 국 복기',
  title: '복기(復棋)',
  intro: '내 차례마다 그때 보이던 것만으로 코치 추천과 비교해요. 국 결과는 끝난 뒤 공개된 패로 풀이해요.',
  close: '돌아가기',
  roundsHeading: '국 고르기',
  roundLabel: (round: string, honba: number) => (honba > 0 ? `${round} ${honba}본장(本場)` : round),
  empty: '복기할 국이 없어요.',
  summaryHeading: '이 국 요약',
  agreement: (agreed: number, judged: number) =>
    judged === 0
      ? '코치와 비교할 차례가 없었어요.'
      : `코치 추천과 같은 선택: ${agreed} / ${judged} (${Math.round((agreed / judged) * 100)}%)`,
  mistakesHeading: '큰 실수',
  noMistakes: '큰 실수는 없었어요.',
  mistakes: {
    missedWin: (turn: number) => `${turn}번째 차례: 화료할 수 있었는데 하지 않았어요.`,
    dealIn: (turn: number, tile: string, seat: string, safe: string) =>
      `${turn}번째 차례: ${seat}의 리치에 ${tile}을(를) 버려 방총했어요. 그 사람이 이미 버린 현물(現物) ${safe}이(가) 손에 있었어요.`,
    dealInSafer: (m: { turn: number; tile: string; seat: string; tier: string; safer: string; saferTier: string }) =>
      `${m.turn}번째 차례: ${m.seat}의 리치에 「${m.tier}」인 ${m.tile}을(를) 버려 방총했어요. 더 안전한 「${m.saferTier}」 패 ${m.safer}이(가) 손에 있었어요.`,
    shantenLoss: (turn: number, mine: number, best: number) =>
      `${turn}번째 차례: 버린 뒤 ${shantenText(mine)} — 추천대로면 ${shantenText(best)}였어요(완성에서 멀어졌어요).`,
  },
  outcomeHeading: '국 결과 · 역 풀이',
  turnsHeading: '내 차례 되감기',
  noTurns: '이 국에서는 내가 고를 차례가 없었어요.',
  prev: '이전',
  next: '다음',
  jumpLabel: '차례로 바로 가기',
  turnTitle: (turn: number, total: number) => `${turn} / ${total}번째 차례`,
  turnButton: (turn: number) => `${turn}`,
  verdict: { same: '추천과 같음', different: '추천과 다름', unjudged: '평가 없음', timedOut: '시간 초과로 자동 처리' },
  timedOutNote: '시간 초과로 자동 처리된 차례예요. 내가 고른 것이 아니라서 평가와 큰 실수에 넣지 않아요.',
  hand: '그때 내 손패',
  target: (seat: string, tile: string) => `${seat}이(가) 버린 ${tile}`,
  discarded: (tile: string) => `내가 버린 패: ${tile}`,
  riichiDiscarded: (tile: string) => `리치(立直)하며 버린 패: ${tile}`,
  coachPick: (tile: string, reason: string) => `코치 추천: ${tile} — ${reason}`,
  alsoGood: (tiles: string) => `같은 효율로 버려도 되는 패: ${tiles}`,
  outlookMine: (shanten: number, incoming: number) => `내 선택 뒤: ${shantenText(shanten)}, 유효패 ${incoming}장`,
  outlookBest: (shanten: number, incoming: number) => `추천 뒤: ${shantenText(shanten)}, 유효패 ${incoming}장`,
  noAdvice: '리치 중이라 버릴 패를 고를 수 없던 차례예요.',
  offered: (actions: string) => `고를 수 있던 것: ${actions}`,
  chose: (action: string) => `내 선택: ${action}`,
  callAdvice: {
    win: '화료할 수 있으면 화료하는 것이 좋아요.',
    yakuhai: '역패(役牌) 퐁은 역이 생기니 울어도 좋아요.',
    keepMenzen: '아직 울지 않은 손이면 넘겨서 멘젠(門前)을 지키는 편이 좋아요. 리치·멘젠쯔모를 노릴 수 있어요.',
    openHand: '이미 운 손이라 손 모양에 따라 달라요. 평가하지 않아요.',
    kan: '깡은 상황에 따라 달라서 평가하지 않아요.',
  },
}
