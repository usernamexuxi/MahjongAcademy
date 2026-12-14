import { teachResult } from './teachResultKo'

/**
 * 초보 단계 대국의 설명 문구. 패 이름·자리 이름은 부르는 쪽이 ko.tile·ko.table.seatNames 로 만들어 넘긴다.
 * 조사가 패 이름(괄호로 끝남)에 붙으면 어색해서 「패 이름 → 결과」 꼴이나 괄호 안에 넣는 꼴로 쓴다.
 */
export const teach = {
  heading: '설명',
  /** 폰처럼 화면이 낮으면 설명 칸이 판을 가려 접을 수 있게 한다. */
  fold: '접기',
  unfold: (count: number) => `펼치기 (${count})`,
  noYaku: {
    tsumo: (tile: string) => `뽑은 패(${tile})로 모양은 완성이지만, 역(役)이 없어서 쯔모할 수 없어요.`,
    ron: (tile: string) => `이 패(${tile})로 모양은 완성되지만, 역(役)이 없어서 론할 수 없어요.`,
    openHand: '울었기 때문에(멘젠이 아님) 리치·멘젠쯔모·핑후는 안 돼요.',
    noRiichi: '리치(立直)를 걸지 않았어요.',
    ronNotTsumo: '멘젠쯔모(門前清自摸和)는 쯔모로 났을 때만 역이에요. 론은 안 돼요.',
    notPinfu: '핑후(平和)는 몸통이 모두 슌쯔이고, 머리가 역패가 아니고, 양면 대기여야 해요. 이 손은 아니에요.',
    yaochu: (names: string) => `1·9·자패(${names})가 있어서 탕야오(断幺九)가 아니에요. 탕야오는 2~8 숫자패로만 만들어요.`,
    kuitanOff: '쿠이탕 없음 규칙이라 울어서 만든 탕야오는 역이 아니에요.',
    noYakuhai: '역패(백·발·중, 자풍패, 장풍패)를 3장 모은 것이 없어요.',
    tipOpen: '울면 역이 없어지기 쉬워요. 울기 전에 역패·탕야오처럼 역이 남는지 먼저 보세요.',
    tipClosed: '멘젠이면 텐파이 때 리치를 걸어 두세요. 그러면 언제 나도 역이 있어요.',
  },
  furiten: {
    discarded: (tile: string, names: string) =>
      `이 패(${tile})로 화료할 수 있지만, 내가 이미 버린 패(${names})가 대기패라 후리텐(振聴)이에요. 론은 안 되고, 쯔모로는 화료할 수 있어요.`,
    passed: (tile: string) =>
      `이 패(${tile})로 화료할 수 있지만, 같은 순번에 대기패를 한 번 넘겨서 후리텐(振聴)이에요. 내가 한 번 버리고 나면 다시 론할 수 있어요. 쯔모는 언제나 돼요.`,
    riichi: (tile: string) =>
      `이 패(${tile})로 화료할 수 있지만, 리치 뒤에 대기패를 넘겨서 이번 국은 계속 후리텐(振聴)이에요. 쯔모로만 화료할 수 있어요.`,
  },
  option: {
    chi: (fromWho: string, called: string, own: string, run: string) => `치(吃): ${fromWho} 버린 ${called} + 내 ${own} → ${run}`,
    pon: (tile: string) => `퐁(碰): 손에 2장 있는 ${tile} + 버린 1장 → 같은 패 3장(커쯔)`,
    daiminkan: (tile: string) => `깡(槓): 손에 3장 있는 ${tile} + 버린 1장 → 4장(깡쯔). 영상패를 한 장 더 뽑아요.`,
    ankan: (tile: string) => `깡(槓): 손에 4장 모인 ${tile} → 안깡(暗槓). 멘젠은 그대로예요.`,
    kakan: (tile: string) => `깡(槓): 퐁한 ${tile} + 손의 4번째 장 → 가깡(加槓).`,
    ron: '론(栄和): 지금 누르면 이 패로 화료해요.',
    tsumo: '쯔모(自摸): 지금 누르면 뽑은 패로 화료해요.',
    kyuushu: '구종구패(九種九牌): 첫 차례에 1·9·자패가 9종 이상이면 이번 국을 무효로 할 수 있어요.',
    pass: '넘기기: 울지 않고 그냥 지나가요.',
  },
  callBreaksMenzen: '치·퐁·깡(남의 패)을 하면 멘젠(門前)이 깨져요. 그 뒤로는 리치를 걸 수 없고 멘젠쯔모·핑후도 안 돼요.',
  callLosesYaku: (option: string) => `⚠ ${option}: 이걸 울면 역이 없어져 화료하기 어려워요.`,
  chiOnlyFromKami: (tile: string, who: string) =>
    `이 패(${tile})는 ${who} 버린 것이라 치를 못 해요. 치는 상가(上家)가 버린 패만 할 수 있어요. 퐁·론은 누구 것이든 돼요.`,
  tenpai: {
    waits: (names: string) => `텐파이(聴牌)! 대기패: ${names} — 이 중 하나가 오면 완성이에요.`,
    both: (tile: string) => `${tile}: 론·쯔모 모두 역이 있어요.`,
    tsumoOnly: (tile: string) => `${tile}: 쯔모로 나면 멘젠쯔모가 역이에요. 론은 역이 없어요.`,
    none: (tile: string) => `${tile}: 역이 없어서 와도 화료할 수 없어요.`,
    riichiHelps: '리치를 걸면 역이 생겨요. 다음 차례에 리치 버튼으로 걸 수 있어요.',
    furiten: (names: string) => `이미 버린 대기패(${names})가 있어 후리텐(振聴): 론은 안 되고 쯔모만 돼요.`,
  },
  riichi:
    '리치(立直): 1000점을 걸고 텐파이를 선언해요. 좋은 점: 역이 1판 생기고 뒷도라도 봐요. 나쁜 점: 그 뒤로는 손을 바꿀 수 없고 뽑은 패를 그대로 버려야 해요.',
  /** 자리 이름 + 주격 조사. 받침 유무가 자리마다 달라 문장마다 붙이지 않고 미리 만들어 둔다(자리 번호 순). */
  subjects: { 0: '내가', 1: '하가(下家)가', 2: '대면(対面)이', 3: '상가(上家)가' },
  called: {
    chi: (who: string, fromWho: string, tile: string) => `${who} 치(吃)했어요: ${fromWho} 버린 ${tile} + 손패 2장 → 앞면으로 놓인 3장(슌쯔)`,
    pon: (who: string, fromWho: string, tile: string) => `${who} 퐁(碰)했어요: ${fromWho} 버린 ${tile} + 손패 2장 → 앞면으로 놓인 같은 패 3장(커쯔)`,
    daiminkan: (who: string, fromWho: string, tile: string) => `${who} 깡(槓)했어요: ${fromWho} 버린 ${tile} + 손패 3장 → 앞면으로 놓인 4장`,
    ankan: (who: string, tile: string) => `${who} 안깡(暗槓)했어요: 손에 4장 모인 ${tile} → 따로 내놓은 4장(멘젠은 그대로)`,
    kakan: (who: string, tile: string) => `${who} 가깡(加槓)했어요: 퐁해 둔 ${tile}에 4번째 장을 더했어요`,
    riichi: (who: string) => `${who} 리치(立直)했어요: 텐파이를 선언했어요. 그 사람의 대기패를 버리면 론당할 수 있어요.`,
  },
  dora: '도라(ドラ)는 가진 장수만큼 점수(판)를 올려 주지만 역은 아니에요. 도라만으로는 화료할 수 없어요.',
  suits: { m: '만', p: '통', s: '삭' },
  handGroups: { set: '몸통', pair: '머리' },
  coach: {
    recommend: (tile: string, reason: string) => `추천: ${tile} 버리기 — ${reason}`,
    reasons: {
      isolatedHonor: (tile: string) => `짝이 없는 자패(${tile})라 쓸모가 적어요.`,
      isolated: (tile: string) => `가까운 패가 없는 외톨이(${tile})라 몸통이 되기 어려워요.`,
      tanyao: (tile: string) => `1·9·자패(${tile})를 정리하면 탕야오(2~8로만)를 노리기 좋아져요.`,
      efficiency: (tile: string) => `몸통이 될 짝(이어진 두 장·쌍)은 남기고, 들어오면 좋은 패가 가장 많이 남는 선택이에요(${tile}).`,
    },
    status: (sets: number, pairs: number, shanten: number) =>
      shanten <= 0
        ? `몸통 ${sets}개 · 머리 ${pairs}개 · 텐파이(한 장만 오면 완성)`
        : `몸통 ${sets}개 · 머리 ${pairs}개 · 완성까지 ${shanten + 1}장 더(${shanten}샹텐)`,
    incoming: (names: string, total: number) => `들어오면 좋은 패: ${names} (남은 ${total}장)`,
    more: '외',
    differs: (tile: string, reason: string) => `추천과 달라요: 추천은 ${tile} — ${reason}`,
  },
  result: teachResult,
}
