import { useState } from 'react'

export interface ToggleSetControls<T> {
  selected: ReadonlySet<T>
  toggle(item: T): void
  clear(): void
}

/** 패를 눌러 고르고 다시 눌러 빼는 선택. limit 를 넘는 추가는 무시한다. */
export function useToggleSet<T>(limit: number): ToggleSetControls<T> {
  const [selected, setSelected] = useState<ReadonlySet<T>>(new Set())
  const toggle = (item: T) =>
    setSelected((current) => {
      const next = new Set(current)
      if (next.has(item)) next.delete(item)
      else if (next.size < limit) next.add(item)
      return next
    })
  return { selected, toggle, clear: () => setSelected(new Set()) }
}
