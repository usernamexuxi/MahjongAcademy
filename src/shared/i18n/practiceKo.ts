/** 6단계 대인전 연습 — 실제 테이블 진행 따라 하기와 선언·타패 시간 제한 문구. */

const won = (points: number) => `${points.toLocaleString('ko-KR')}점`

/** 자리를 가리키는 말. 0 = 기준인 사람 자신, 1 = 오른쪽(반시계 다음), 2 = 맞은편, 3 = 왼쪽. */
const RELATIVE = ['자기 자신', '오른쪽 사람', '맞은편 사람', '왼쪽 사람'] as const
const SEAT_NAMES = ['동가(東家)', '남가(南家)', '서가(西家)', '북가(北家)'] as const
const WIND_NAMES = ['동(東)', '남(南)', '서(西)', '북(北)'] as const

export const practice = {
  open: '테이블 진행',
  title: '실제 테이블 진행 따라 하기',
  back: '단계 선택으로',
  intro: '실제 마작판에서는 자리·친 정하기, 패 나누기, 점봉 주고받기를 사람이 직접 해요. 한 단계씩 눌러 보며 익혀요.',
  stepsLabel: '진행 단계',
  start: '해 보기',
  steps: {
    seat: { name: '1. 자리 정하기', text: '바람패를 하나씩 뽑아 앉을 자리를 정해요.' },
    dealer: { name: '2. 친 정하기', text: '주사위를 두 번 굴려 첫 친(起家)을 정해요.' },
    deal: { name: '3. 패산과 배패', text: '어느 패산에서 패를 떼어 나눌지 정해요.' },
    sticks: { name: '4. 점봉 내기', text: '화료·리치 때 낼 점봉을 직접 골라요.' },
  },
  relative: (offset: number) => RELATIVE[offset] ?? '',
  seatName: (offset: number) => SEAT_NAMES[offset] ?? '',
  windName: (offset: number) => WIND_NAMES[offset] ?? '',
  correct: '맞았어요!',
  wrong: '아쉬워요.',
  next: '다음',
  again: '다시 하기',
  seat: {
    howTo: '엎어 둔 바람패 넷을 섞었어요. 하나를 골라 뒤집어요.',
    pick: (n: number) => `${n}번째 패 고르기`,
    drew: (wind: string) => `「${wind}」을 뽑았어요.`,
    question: '동(東)을 뽑은 사람이 임시 친인 가동(仮東)으로 먼저 앉아요. 당신은 가동에게서 보아 어디에 앉을까요?',
    explain:
      '가동부터 반시계 방향(오른쪽)으로 남·서·북 순서로 앉아요. 남은 가동의 오른쪽, 서는 맞은편, 북은 왼쪽이에요. 게임도 이 방향으로 돌아요.',
  },
  dice: {
    roll: '주사위 굴리기',
    rolled: (a: number, b: number) => `주사위 ${a}·${b}, 합은 ${a + b}`,
    rule: '눈의 합을 굴린 사람부터 반시계 방향으로 세요. 1·5·9는 자기 자신, 2·6·10은 오른쪽, 3·7·11은 맞은편, 4·8·12는 왼쪽이에요.',
  },
  dealer: {
    firstHowTo: '가동(동을 뽑은 사람)이 먼저 주사위를 굴려요.',
    firstQuestion: '이 합이면 두 번째로 주사위를 굴릴 사람은 가동에게서 보아 누구일까요?',
    secondHowTo: (who: string) => `${who}이 두 번째로 주사위를 굴려요.`,
    secondQuestion: '이 합이면 첫 친(起家)은 두 번째로 굴린 사람에게서 보아 누구일까요?',
    result: (who: string) => `가동에게서 보아 ${who}이 첫 친이 되어 동가(東家)에 앉고 동1국을 시작해요.`,
  },
  deal: {
    build: '패를 모두 엎어 섞은 뒤, 네 사람이 자기 앞에 17장씩 2층으로 쌓아 패산을 만들어요(전자동 탁자는 버튼으로 올라와요).',
    howTo: '이제 친이 주사위를 굴려 배패를 시작할 패산을 정해요.',
    wallQuestion: '이 합이면 누구 앞의 패산에서 떼어 낼까요? (친에게서 보아)',
    wallOption: (seat: string) => `${seat} 앞 패산`,
    split: (sum: number) =>
      `그 패산의 오른쪽 끝에서 ${sum}단을 세어 떼어 놓아요. 떼어 놓은 쪽 7단(14장)은 왕패(王牌)라 쓰지 않고, 왕패 왼쪽에서 3번째 윗장을 뒤집어 도라 표시패로 삼아요.`,
    countQuestion: '떼어 낸 곳 왼쪽부터 동가→남가→서가→북가 순으로 4장씩 세 번, 1장씩 한 번 가져가요. 친은 처음에 모두 몇 장을 받을까요?',
    countOption: (n: number) => `${n}장`,
    countExplain: '친은 첫 쯔모패까지 14장을 받아요. 마지막 차례에 2장을 한꺼번에 가져가고, 첫 패를 버리면서 게임이 시작돼요.',
  },
  sticks: {
    stockLabel: '내 점봉',
    trayLabel: '낼 점봉',
    stick: (points: number) => `${won(points)}봉`,
    add: (points: number, left: number) => `${won(points)}봉 하나 내기 (${left}개 남음)`,
    remove: (points: number) => `${won(points)}봉 하나 돌려받기`,
    emptyTray: '아직 고른 점봉이 없어요.',
    traySum: (points: number) => `고른 합: ${won(points)}`,
    pay: '이대로 내기',
    clear: '모두 돌려받기',
    start: '처음 점봉은 1만 점봉 1개, 5천 점봉 2개, 1천 점봉 4개, 5백 점봉 1개, 백 점봉 5개로 25,000점이에요.',
    riichi: '리치(立直)를 선언했어요. 공탁할 점봉을 버림패 앞에 내 주세요.',
    ronWin: (winner: string, han: string) => `${winner} ${han} 론 화료했어요. 버린 사람은 당신이에요.`,
    tsumoWin: (winner: string, han: string, payer: string) => `${winner} ${han} 쯔모 화료했어요. 당신은 ${payer}`,
    winnerDealer: '친(親)이',
    winnerChild: '자(子)가',
    payerDealer: '친이에요.',
    payerChild: '자예요.',
    hanFu: (han: number, fu: number) => `${han}판 ${fu}부로`,
    hanOnly: (han: number) => `${han}판으로`,
    announce: (points: number) => `화료한 사람이 「${won(points)}」이라고 말했어요.`,
    announceSplit: (child: number, dealer: number) => `화료한 사람이 「자 ${won(child)}, 친 ${won(dealer)}」이라고 말했어요.`,
    announceAll: (each: number) => `화료한 사람이 「모두 ${won(each)}씩」이라고 말했어요.`,
    honba: (n: number) => `지금은 ${n}본장이에요. 본장 1개마다 론은 300점, 쯔모는 한 사람당 100점을 더 내요.`,
    question: '낼 점봉을 골라 주세요.',
    paid: (points: number) => `${won(points)}을 정확히 냈어요.`,
    owed: (points: number) => `낼 점수는 ${won(points)}이에요.`,
    tooMuch: (points: number) => `${won(points)} 더 냈어요. 거스름을 받지 않도록 딱 맞춰 내요.`,
    tooLittle: (points: number) => `${won(points)} 덜 냈어요.`,
  },
  timer: {
    left: (seconds: number) => `남은 시간 ${seconds}초`,
    label: '선언·타패 남은 시간',
  },
}
