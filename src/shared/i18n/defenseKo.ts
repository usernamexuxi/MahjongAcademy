import type { DangerReason, DangerTier } from '../../ai/danger'

/** 4단계(상급) 대국의 위험패 표시 문구. who 는 자리 이름 + 주격 조사(ko.teach.subjects). */
export const defense = {
  tiers: { safe: '안전', low: '조금 위험', mid: '위험', high: '매우 위험' } satisfies Record<DangerTier, string>,
  /** 패 위 작은 표지. 좁은 패 폭에 들어가게 줄였고 전체 이름은 범례·근거에 있다. */
  badges: { safe: '안전', low: '조금', mid: '위험', high: '매우' } satisfies Record<DangerTier, string>,
  legend: (seats: string) => `위험패 표시 — ${seats} 기준. 패에 마우스를 올리거나 고르면 근거가 보여요.`,
  reasons: {
    genbutsu: (who: string) => `현물(現物): ${who} 이미 버린 패라 그 사람에게는 론당하지 않아요`,
    passedAfterRiichi: (who: string) => `현물(現物): ${who} 리치한 뒤에 나온 패를 넘겨서 론할 수 없어요`,
    honorKokushiOnly: () => '자패(字牌): 다른 석 장이 모두 보여서 국사무쌍(国士無双) 말고는 이 패로 론할 수 없어요',
    honorOneLeft: () => '자패(字牌): 안 보인 한 장이 남아 단기(単騎, 지옥대기)·국사무쌍(国士無双)에 맞을 수 있어요',
    honorTwoLeft: () => '자패(字牌): 안 보인 두 장이 남아 단기(単騎)·샤보(双碰) 대기에 맞을 수 있어요',
    honorFresh: () => '아직 거의 안 보인 자패(字牌) — 단기(単騎)·샤보(双碰) 대기에 맞을 수 있어요',
    suji: (who: string) => `스지(筋): ${who} 버린 패와 3 차이라 양면(両面) 대기에는 맞지 않아요`,
    halfSuji: () => '반스지: 한쪽 스지만 버려져 있어 다른 쪽 양면 대기에 맞을 수 있어요',
    kabe: () => '벽(壁): 옆 패가 넉 장 다 보여서 이 패를 기다리는 양면 대기가 될 수 없어요',
    terminal: () => '근거 없는 1·9 수패 — 양면 대기는 한 모양에만 걸려요',
    nearTerminal: () => '근거 없는 2·8 수패',
    middle: () => '근거 없는 가운데 수패 — 양면 대기 두 모양에 다 걸려요',
    dora: () => '도라(ドラ)거나 그 옆 패라 맞으면 점수가 커요',
  } satisfies Record<DangerReason, (who: string) => string>,
  tileLabel: (tile: string, danger: string) => `${tile} — ${danger}`,
}
