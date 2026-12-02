import type { TileKind } from '../../../engine/tiles/tile'
import { ko } from '../../i18n/ko'
import { TILE_VIEW_HEIGHT, TILE_VIEW_WIDTH, TileGlyph } from './glyphs'
import styles from './TileFace.module.css'

export type TileSize = 'sm' | 'md' | 'lg'

export interface TileFaceProps {
  kind: TileKind
  red?: boolean
  size?: TileSize
  facedown?: boolean
  /** 울어서 받은 패처럼 옆으로 눕힌다. 자리 폭도 함께 바뀐다. */
  rotated?: boolean
  highlight?: boolean
}

const SIZE_CLASS: Record<TileSize, string | undefined> = {
  sm: styles.sm,
  md: styles.md,
  lg: styles.lg,
}

// CSS transform 으로 돌리면 차지하는 자리는 세로 그대로라, 좌표계 자체를 눕혀 레이아웃 폭을 맞춘다.
const ROTATE_TRANSFORM = `translate(0 ${TILE_VIEW_WIDTH}) rotate(-90)`

export function TileFace({
  kind,
  red = false,
  size = 'md',
  facedown = false,
  rotated = false,
  highlight = false,
}: TileFaceProps) {
  const label = facedown ? ko.tileBack : ko.tile(kind)
  const className = [styles.tile, SIZE_CLASS[size], rotated && styles.rotated, highlight && styles.highlight]
    .filter(Boolean)
    .join(' ')
  const viewBox = rotated
    ? `0 0 ${TILE_VIEW_HEIGHT} ${TILE_VIEW_WIDTH}`
    : `0 0 ${TILE_VIEW_WIDTH} ${TILE_VIEW_HEIGHT}`

  return (
    <svg role="img" aria-label={label} viewBox={viewBox} className={className}>
      <title>{label}</title>
      <g transform={rotated ? ROTATE_TRANSFORM : undefined}>
        <rect
          x={1}
          y={1}
          width={TILE_VIEW_WIDTH - 2}
          height={TILE_VIEW_HEIGHT - 2}
          rx={6}
          className={facedown ? styles.back : styles.face}
        />
        {!facedown && <TileGlyph kind={kind} red={red} />}
      </g>
    </svg>
  )
}
