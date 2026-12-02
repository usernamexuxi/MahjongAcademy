import type { RoundAction } from '../../engine/game/types'
import type { TileKind } from '../../engine/tiles/tile'
import type { YakuId } from '../../engine/yaku/types'
import { HANJA_NUMERALS, HONOR_HANJA, SUIT_HANJA } from './hanja'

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
type ActionLabelKey = RoundAction['type'] | 'kan' | 'riichi'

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
}

/** 아래 나부터 반시계 방향(하가·대면·상가) 순서. 자리 번호 0~3 과 같다. */
const seatNames = ['나', '하가(下家)', '대면(対面)', '상가(上家)'] as const

const table = {
  seatNames,
  round: (windKind: TileKind, number: number) => `${tile(windKind)} ${number}국(局)`,
  honba: '본장(本場)',
  riichiSticks: '공탁(供託)',
  wallRemaining: '남은 패',
  doraIndicators: '도라 표시패(ドラ表示牌)',
  riichiMark: '리치 중',
  red: '빨강',
  chooseRiichiDiscard: '리치하고 버릴 패를 고르세요',
  cancel: '취소',
  aiThinking: '상대가 생각하는 중…',
  aiError: '상대의 차례를 진행하지 못했습니다.',
  retry: '다시 시도',
  outcome: {
    win: '화료(和了)',
    exhaustive: '황패유국(荒牌流局)',
    abortive: '도중유국(途中流局)',
  },
  winBy: { tsumo: '쯔모(自摸)', ron: '론(栄和)' },
  nextRound: '다음 국',
  agariyameQuestion: '1위 친입니다. 여기서 대국을 끝낼까요?',
  agariyameEnd: '여기서 끝내기',
  agariyameContinue: '계속',
  matchFinished: '대국이 끝났습니다.',
}

export const ko = {
  app: { title: '리치 마작(立直麻雀)' },
  table,
  yaku,
  tile,
  tileBack: '뒷면',
  action,
}
