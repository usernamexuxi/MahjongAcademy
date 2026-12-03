import { ko } from '../../../shared/i18n/ko'
import buttons from '../../../shared/ui/buttons.module.css'
import type { HintState } from '../../teach'

/** 3단계 대국의 힌트 버튼. 청할 수 있고 아직 보지 않은 차례에만 나온다. */
export function HintButton({ hint }: { hint: HintState }) {
  if (!hint.available || hint.shown) return null
  return (
    <button type="button" className={buttons.button} onClick={hint.request}>
      {ko.hint.button}
    </button>
  )
}
