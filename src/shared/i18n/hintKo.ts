/** 3단계(중급) 대국의 힌트와 점수 맞혀 보기 문구. */
export const hint = {
  button: '힌트',
  heading: '힌트',
  quiz: {
    title: '몇 점일까?',
    question: '이번 화료로 받는 점수를 골라 보세요. (본장(本場)·공탁(供託)은 빼고)',
    option: (points: number) => `${points}점`,
    skip: '건너뛰기',
    correct: (points: number) => `정답! ${points}점이에요.`,
    wrong: (chosen: number, points: number) => `아쉬워요. ${chosen}점이 아니라 ${points}점이에요.`,
    showResult: '풀이 보기',
  },
}
