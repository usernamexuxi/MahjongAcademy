import { useLayoutEffect, useRef, type RefObject } from 'react'

/** 줄이는 비율의 하한. 이보다 작으면 패를 알아볼 수 없어, 차라리 잘리게 둔다. */
const MIN_SCALE = 0.4

/** 담는 칸 안에 내용이 다 들어가는 비율(1 이하). 크기 0 은 아직 그려지지 않은 것이라 1 로 둔다. */
export function fitScale(box: { width: number; height: number }, content: { width: number; height: number }): number {
  if (content.width === 0 || content.height === 0 || box.width === 0 || box.height === 0) return 1
  const scale = Math.min(1, box.width / content.width, box.height / content.height)
  return Math.max(MIN_SCALE, scale)
}

/**
 * 가운데 판(버림패 넷 + 정보판)을 그 칸에 맞춰 줄인다. 판의 제 크기는 기기마다 고정인데 칸은 화면에 따라
 * 달라서, 폰 가로처럼 낮은 화면에서는 판이 칸을 넘쳐 위 자리·내 손패와 겹쳤다. 칸과 판의 크기를 지켜보다
 * 줄일 비율을 CSS 변수 --fit 으로 넘긴다(transform 은 배치를 바꾸지 않아 다른 칸을 밀지 않는다).
 * 비율이 화면 크기에 따라 매번 달라 정적 CSS 로 정할 수 없어 CSS 변수만 DOM 에 쓴다.
 */
export function useFitScale<Box extends HTMLElement, Content extends HTMLElement>(): {
  boxRef: RefObject<Box | null>
  contentRef: RefObject<Content | null>
} {
  const boxRef = useRef<Box>(null)
  const contentRef = useRef<Content>(null)
  useLayoutEffect(() => {
    const box = boxRef.current
    const content = contentRef.current
    if (box === null || content === null || typeof ResizeObserver === 'undefined') return
    const update = () => {
      // offsetWidth/Height 는 transform 앞의 제 크기라 줄인 뒤에도 같은 값을 준다.
      const scale = fitScale(
        { width: box.clientWidth, height: box.clientHeight },
        { width: content.offsetWidth, height: content.offsetHeight },
      )
      content.style.setProperty('--fit', String(scale))
    }
    update()
    const observer = new ResizeObserver(update)
    observer.observe(box)
    observer.observe(content)
    return () => observer.disconnect()
  }, [])
  return { boxRef, contentRef }
}
