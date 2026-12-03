import type { TileKind } from '../../../../engine/tiles/tile'
import { TileFace } from '../../../../shared/ui/tile/TileFace'
import styles from '../Tutorial.module.css'

interface TileToggleProps {
  kind: TileKind
  red?: boolean
  selected: boolean
  disabled: boolean
  onToggle(): void
}

/** 눌러서 고르는 패. 고른 상태는 테두리 색만이 아니라 aria-pressed 와 위로 올라간 위치로도 드러낸다. */
export function TileToggle({ kind, red = false, selected, disabled, onToggle }: TileToggleProps) {
  return (
    <button
      type="button"
      aria-pressed={selected}
      disabled={disabled}
      className={`${styles.tileButton} ${selected ? styles.tileSelected : ''}`}
      onClick={onToggle}
    >
      <TileFace kind={kind} red={red} size="lg" highlight={selected} />
    </button>
  )
}
