import type { AiLevel } from '../../ai/players'
import type { AbortiveReason, RoundAction } from '../../engine/game/types'
import type { FuLabel } from '../../engine/scoring/fu'
import type { LimitName } from '../../engine/scoring/points'
import type { TileKind } from '../../engine/tiles/tile'
import type { YakuId } from '../../engine/yaku/types'
import { defense } from './defenseKo'
import { drills } from './drillsKo'
import { HANJA_NUMERALS, HONOR_HANJA, SUIT_HANJA } from './hanja'
import { hint } from './hintKo'
import { personality } from './personalityKo'
import { practice } from './practiceKo'
import { review } from './reviewKo'
import { sound } from './soundKo'
import { stats } from './statsKo'
import { teach } from './teachKo'
import { tutorial } from './tutorialKo'

const yaku: Record<YakuId, string> = {
  riichi: '리치(立直)',
  doubleRiichi: '더블리치(ダブル立直)',
  ippatsu: '일발(一発)',
  menzenTsumo: '멘젠쯔모(門前清自摸和)',
  tanyao: '탕야오(断幺九)',
  pinfu: '핑후(平和)',
  iipeikou: '이페코(一盃口)',
  yakuhaiSeat: '자풍패(自風牌)',
  yakuhaiRound: '장풍패(場風牌)',
  haku: '백(白)',
  hatsu: '발(發)',
  chun: '중(中)',
  haitei: '해저로월(海底撈月)',
  houtei: '하저로어(河底撈魚)',
  rinshan: '영상개화(嶺上開花)',
  chankan: '창깡(槍槓)',
  sanshoku: '삼색동순(三色同順)',
  sanshokuDoukou: '삼색동각(三色同刻)',
  ittsu: '일기통관(一気通貫)',
  sanankou: '산안커(三暗刻)',
  sankantsu: '산깡쯔(三槓子)',
  toitoi: '또이또이(対々和)',
  ryanpeikou: '량페코(二盃口)',
  chiitoitsu: '치또이쯔(七対子)',
  honitsu: '혼일색(混一色)',
  chinitsu: '청일색(清一色)',
  chanta: '찬타(混全帯幺九)',
  junchan: '준찬타(純全帯幺九)',
  honroutou: '혼노두(混老頭)',
  shousangen: '소삼원(小三元)',
  kokushi: '국사무쌍(国士無双)',
  suuankou: '스안커(四暗刻)',
  daisangen: '대삼원(大三元)',
  shousuushii: '소사희(小四喜)',
  daisuushii: '대사희(大四喜)',
  tsuuiisou: '자일색(字一色)',
  chinroutou: '청노두(清老頭)',
  ryuuiisou: '녹일색(緑一色)',
  chuuren: '구련보등(九蓮宝燈)',
  suukantsu: '스깡쯔(四槓子)',
  tenhou: '천화(天和)',
  chiihou: '지화(地和)',
}

const SUIT_KO = ['만', '통', '삭'] as const
const HONOR_KO = ['동', '남', '서', '북', '백', '발', '중'] as const
const KINDS_PER_SUIT = 9
const FIRST_HONOR = 27

/** 패 이름. 범위 밖 kind 는 엔진 버그이므로 이름을 지어내지 않고 예외를 던진다. */
function tile(kind: TileKind): string {
  const name = kind >= FIRST_HONOR ? honorTileName(kind) : suitedTileName(kind)
  if (name === undefined) throw new Error(`패 종류 번호가 범위를 벗어났습니다: ${kind}`)
  return name
}

function honorTileName(kind: TileKind): string | undefined {
  const name = HONOR_KO[kind - FIRST_HONOR]
  const hanja = HONOR_HANJA[kind - FIRST_HONOR]
  if (name === undefined || hanja === undefined) return undefined
  return `${name}(${hanja})`
}

function suitedTileName(kind: TileKind): string | undefined {
  const suitIndex = Math.floor(kind / KINDS_PER_SUIT)
  const suitKo = SUIT_KO[suitIndex]
  const suitHanja = SUIT_HANJA[suitIndex]
  const numeral = HANJA_NUMERALS[kind % KINDS_PER_SUIT]
  if (suitKo === undefined || suitHanja === undefined || numeral === undefined) return undefined
  return `${(kind % KINDS_PER_SUIT) + 1}${suitKo}(${numeral}${suitHanja})`
}

// 깡·리치는 엔진 행동 종류가 아니라 버튼 묶음 이름이다(깡 3종을 한 버튼으로, 리치는 버리기의 선언).
// withRedFive 는 같은 울음이 빨간 5를 쓰느냐로 갈릴 때 버튼 뒤에 붙인다.
type ActionLabelKey = RoundAction['type'] | 'kan' | 'riichi' | 'withRedFive'

const action: Record<ActionLabelKey, string> = {
  discard: '버리기',
  tsumo: '쯔모(自摸)',
  ron: '론(栄和)',
  pass: '넘기기',
  chi: '치(吃)',
  pon: '퐁(碰)',
  kan: '깡(槓)',
  daiminkan: '대명깡(大明槓)',
  ankan: '안깡(暗槓)',
  kakan: '가깡(加槓)',
  kyuushu: '구종구패(九種九牌)',
  riichi: '리치(立直)',
  withRedFive: '빨간 5 포함',
}

/** 아래 나부터 반시계 방향(하가·대면·상가) 순서. 자리 번호 0~3 과 같다. */
const seatNames = ['나', '하가(下家)', '대면(対面)', '상가(上家)'] as const

const table = {
  seatNames,
  handCount: (count: number) => `손패 ${count}장`,
  rotate: { title: '폰을 가로로 돌려 주세요', text: '대국 화면은 탁자가 가로로 넓어서 폰을 가로로 들어야 패가 다 보여요.' },
  round: (windKind: TileKind, number: number) => `${tile(windKind)} ${number}국(局)`,
  honba: '본장(本場)',
  riichiSticks: '공탁(供託)',
  wallRemaining: '남은 패',
  doraIndicators: '도라 표시패(ドラ表示牌)',
  doraIs: (names: string) => `도라: ${names}`,
  /** 누가 울거나 리치하면 그 자리 곁에 잠깐 띄우는 말. */
  callBubble: { chi: '치(吃)!', pon: '퐁(碰)!', kan: '깡(槓)!', riichi: '리치(立直)!' },
  riichiMark: '리치 중',
  red: '빨강',
  chooseRiichiDiscard: '리치하고 버릴 패를 고르세요',
  cancel: '취소',
  aiThinking: '상대가 생각하는 중…',
  aiError: '상대의 차례를 진행하지 못했습니다.',
  retry: '다시 시도',
}

const limit: Record<LimitName, string> = {
  mangan: '만관(満貫)',
  haneman: '하네만(跳満)',
  baiman: '배만(倍満)',
  sanbaiman: '삼배만(三倍満)',
  yakuman: '역만(役満)',
}

const fuLabel: Record<FuLabel, string> = {
  base: '부저(副底)',
  menzenRon: '멘젠론(門前栄和)',
  tsumo: '쯔모(自摸)',
  openKoutsuSimple: '밍커 중장패(明刻)',
  openKoutsuYaochu: '밍커 요구패(明刻)',
  closedKoutsuSimple: '안커 중장패(暗刻)',
  closedKoutsuYaochu: '안커 요구패(暗刻)',
  openKanSimple: '밍깡 중장패(明槓)',
  openKanYaochu: '밍깡 요구패(明槓)',
  closedKanSimple: '안깡 중장패(暗槓)',
  closedKanYaochu: '안깡 요구패(暗槓)',
  pairYakuhai: '역패 머리(雀頭)',
  waitKanchan: '간짱 대기(嵌張)',
  waitPenchan: '변짱 대기(辺張)',
  waitTanki: '단기 대기(単騎)',
  chiitoi: '치또이쯔(七対子)',
  openPinfuMin: '울음 핑후형 보정',
  roundUp: '올림(切り上げ)',
}

const abortive: Record<AbortiveReason, string> = {
  kyuushu: '구종구패(九種九牌)',
  suufon: '사풍연타(四風連打)',
  suukan: '사깡유국(四槓散了)',
  suucha: '사가리치(四家立直)',
  tripleRon: '삼가화(三家和)',
}

const han = (count: number) => `${count}판(飜)`

const result = {
  outcome: {
    win: '화료(和了)',
    exhaustive: '황패유국(荒牌流局)',
    abortive: '도중유국(途中流局)',
  },
  abortive,
  winBy: { tsumo: '쯔모(自摸)', ron: '론(栄和)' },
  ronFrom: (seat: string) => `${seat}의 타패`,
  liable: (seat: string) => `책임지불(包): ${seat}`,
  winTile: '화료패',
  yakuHeading: '역(役)',
  fuHeading: '부(符) 계산',
  fuTotal: '합계',
  han,
  fu: (count: number) => `${count}부(符)`,
  dora: '도라(ドラ)',
  uraDora: '뒷도라(裏ドラ)',
  redDora: '빨간 5(赤ドラ)',
  uraIndicators: '뒷도라 표시패',
  yakuman: limit.yakuman,
  yakumanTimes: (count: number) => (count > 1 ? `${limit.yakuman} ×${count}` : limit.yakuman),
  limit,
  fuLabel,
  pointsLine: (parts: string, points: number) => `${parts} → ${points}점`,
  bonusLine: (hand: number, extra: number) => `화료 점수 ${hand}점 + 본장·공탁 ${extra}점`,
  scoreChanges: '점수 변화',
  tenpai: '텐파이(聴牌)',
  noten: '노텐(不聴)',
  nagashi: '유국만관(流し満貫)',
  nextRound: '다음 국',
  agariyameQuestion: '화료중지(和了止め): 1위 친이라 여기서 대국을 끝낼 수 있습니다. 끝낼까요?',
  agariyameEnd: '여기서 끝내기',
  agariyameContinue: '계속',
  matchFinished: '대국이 끝났습니다.',
  showStandings: '최종 결과 보기',
}

const matchEnd = {
  title: '대국 종료',
  rank: '순위',
  seat: '자리',
  points: '점수',
  result: '결과(우마·오카 포함)',
  rankLabel: (rank: number) => `${rank}위`,
  signedResult: (value: number) => (value > 0 ? `+${value.toFixed(1)}` : value.toFixed(1)),
  home: '홈으로',
}

const home = {
  heading: '자유 대국 — 대국 설정',
  length: '대국 길이',
  lengths: { single: '1국만', east: '동풍전(東風戦)', south: '반장전(半荘戦)' },
  redFives: '빨간 5(赤ドラ)',
  kuitan: '쿠이탕(喰い断)',
  aiLevel: 'AI 강도',
  aiLevels: { weak: '약함', normal: '보통', strong: '강함', strongest: '최강', human: '사람다움' } satisfies Record<AiLevel, string>,
  on: '있음',
  off: '없음',
  start: '시작',
  backToLevels: '단계 선택으로',
}

type LevelTextId = 1 | 2 | 3 | 4 | 5 | 6

// 배우는 것은 설계 §5 문구를 바탕으로, 튜토리얼을 1단계에 모은 결정(2026-12-03)에 맞춰 1·2단계만 고쳤다. 해 보는 것은 지금 실제로 할 수 있는 것만 적는다.
const levelItems: Record<LevelTextId, { name: string; learn: string; practice: string }> = {
  1: {
    name: '완전 초보',
    learn: '패 34종 이름, 몸통(슌쯔·커쯔) 4개 + 머리 1개, 텐파이·화료, 쯔모·론, 울기, 역이 하나는 있어야 화료, 기본 역, 후리텐',
    practice: '튜토리얼: 짜인 패로 몸통 맞추기, 「어떤 패가 오면 완성?」, 역 맞히기 · 연습 대국: 1국, 상대는 약하고 화면이 이유를 설명해 줘요',
  },
  2: {
    name: '초급',
    learn: '퐁·치·깡, 역이 하나는 있어야 화료, 기본 역(리치·멘젠쯔모·탕야오·핑후·역패·이페코 등), 후리텐 — 실제 대국에서 직접 겪으며',
    practice: '설명을 들으면서 1국 대국: 화료 못 하는 이유·버튼 뜻·텐파이를 화면이 알려 주고, 상대는 약해요',
  },
  3: {
    name: '중급',
    learn: '부·판 점수 계산, 도라·아카도라, 패 효율(샹텐·유효패), 역 전체',
    practice: '힌트를 쓰며 1국 대국 · 문제집',
  },
  4: {
    name: '상급',
    learn: '수비(현물·스지·벽·안전패), 리치에 맞설지 접을지',
    practice: '위험패 문제집 · 동풍전(東風戦) 대국: 상대는 강한 AI, 리치가 나오면 내 손패마다 위험도를 보여 줘요',
  },
  5: {
    name: '최상급',
    learn: '점수 상황 판단(마지막 국·순위), 상대 읽기',
    practice: '반장전(半荘戦) 대국: 상대는 최강 AI, 도움 없이 점수 상황을 보며 쳐요',
  },
  6: {
    name: '대인전 연습',
    learn: '실제 테이블 진행(자리·친 정하기, 점봉 주고받기, 선언 타이밍)',
    practice: '테이블 진행 따라 하기 · 반장전(半荘戦) 대국: 상대는 성격마다 습관이 다르고 가끔 실수하는 사람다운 AI, 선언·타패 시간 제한, 힌트 없음',
  },
}

const levels = {
  heading: '단계 선택',
  intro: '어느 단계든 바로 들어갈 수 있어요. 처음이라면 1단계부터 시작해 보세요.',
  levelLabel: (id: number) => `${id}단계`,
  learn: '배우는 것',
  practice: '해 보는 것',
  startTutorial: '튜토리얼 시작',
  startMatch: '대국 시작',
  practiceMatch: '연습 대국',
  freeMatchHint: '대국 길이와 규칙을 직접 고르고 싶다면',
  freeMatch: '자유 대국',
  items: levelItems,
}

export const ko = {
  app: { title: '리치 마작(立直麻雀)' },
  table,
  result,
  matchEnd,
  home,
  levels,
  tutorial,
  teach,
  drills,
  review,
  stats,
  sound,
  hint,
  defense,
  personality,
  practice,
  yaku,
  tile,
  tileBack: '뒷면',
  action,
}
