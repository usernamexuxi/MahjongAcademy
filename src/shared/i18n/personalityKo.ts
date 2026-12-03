import type { Personality } from '../../ai/personality'

/** 6단계 사람다운 AI 의 성격. 상대 자리 옆에 작게 적어 습관을 읽어 보게 한다. */
export const personality = {
  names: {
    caller: '울기 좋아함',
    defender: '수비형',
    riichiLover: '리치 좋아함',
    speedster: '빠른 화료형',
  } satisfies Record<Personality, string>,
  label: (name: string) => `성격: ${name}`,
}
