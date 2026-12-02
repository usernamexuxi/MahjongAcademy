/**
 * 같은 값이 여러 번 나올 수 있는 목록(도라 표시패·부 항목)에 안정적인 key 를 붙인다.
 * 값과 그 값이 몇 번째로 나왔는지로 만들므로 배열 위치가 아니라 내용에 묶인다.
 */
export function withOccurrenceKeys<T>(items: readonly T[], identity: (item: T) => string | number): { key: string; item: T }[] {
  const seen = new Map<string | number, number>()
  return items.map((item) => {
    const id = identity(item)
    const occurrence = seen.get(id) ?? 0
    seen.set(id, occurrence + 1)
    return { key: `${id}#${occurrence}`, item }
  })
}
