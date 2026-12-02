import type { ReactElement } from 'react'
import { numberOf, suitOf, type TileKind } from '../../../engine/tiles/tile'
import styles from './TileFace.module.css'

/** 패 그림 좌표계. 32:44 토큰 비율과 같아 크기를 바꿔도 여백이 생기지 않는다. */
export const TILE_VIEW_WIDTH = 64
export const TILE_VIEW_HEIGHT = 88
const CX = TILE_VIEW_WIDTH / 2

/** [x, y, 반지름] */
type Pip = readonly [number, number, number]
/** [x, y] 막대 중심 */
type Stick = readonly [number, number]

const PIN_LAYOUTS: readonly (readonly Pip[])[] = [
  [[32, 44, 22]],
  [[32, 24, 13], [32, 64, 13]],
  [[17, 20, 11], [32, 44, 11], [47, 68, 11]],
  [[20, 26, 11], [44, 26, 11], [20, 62, 11], [44, 62, 11]],
  [[18, 20, 10], [46, 20, 10], [32, 44, 10], [18, 68, 10], [46, 68, 10]],
  [[21, 20, 10], [43, 20, 10], [21, 44, 10], [43, 44, 10], [21, 68, 10], [43, 68, 10]],
  [
    [16, 15, 7.5], [32, 25, 7.5], [48, 35, 7.5],
    [21, 53, 9], [43, 53, 9], [21, 73, 9], [43, 73, 9],
  ],
  [
    [21, 14, 9], [43, 14, 9], [21, 34, 9], [43, 34, 9],
    [21, 54, 9], [43, 54, 9], [21, 74, 9], [43, 74, 9],
  ],
  [
    [15, 20, 9], [32, 20, 9], [49, 20, 9],
    [15, 44, 9], [32, 44, 9], [49, 44, 9],
    [15, 68, 9], [32, 68, 9], [49, 68, 9],
  ],
]

// 1삭은 장식 문양으로 따로 그리므로 첫 칸은 비워 둔다.
const SOU_LAYOUTS: readonly (readonly Stick[])[] = [
  [],
  [[32, 24], [32, 64]],
  [[32, 24], [20, 64], [44, 64]],
  [[20, 24], [44, 24], [20, 64], [44, 64]],
  [[17, 22], [47, 22], [32, 44], [17, 66], [47, 66]],
  [[16, 24], [32, 24], [48, 24], [16, 64], [32, 64], [48, 64]],
  [[32, 16], [16, 46], [32, 46], [48, 46], [16, 70], [32, 70], [48, 70]],
  [[13, 24], [26, 24], [38, 24], [51, 24], [13, 64], [26, 64], [38, 64], [51, 64]],
  [[16, 16], [32, 16], [48, 16], [16, 44], [32, 44], [48, 44], [16, 72], [32, 72], [48, 72]],
]

const STICK_WIDTH = 8
const STICK_HEIGHT = 22

const MAN_NUMERALS = ['一', '二', '三', '四', '五', '六', '七', '八', '九'] as const
const HONOR_GLYPHS = [
  { char: '東', ink: styles.inkWind },
  { char: '南', ink: styles.inkWind },
  { char: '西', ink: styles.inkWind },
  { char: '北', ink: styles.inkWind },
  { char: '白', ink: styles.inkHaku },
  { char: '發', ink: styles.inkHatsu },
  { char: '中', ink: styles.inkChun },
] as const
const HAKU_INDEX = 4

function layoutAt<T>(layouts: readonly T[], n: number): T {
  const layout = layouts[n - 1]
  if (layout === undefined) throw new Error(`패 그림이 없는 숫자입니다: ${n}`)
  return layout
}

function ManGlyph({ n, red }: { n: number; red: boolean }) {
  return (
    <g className={styles.glyphText} textAnchor="middle" fill="currentColor">
      <text x={CX} y={38} fontSize={28} className={red ? styles.inkRedFive : styles.inkNumeral}>
        {layoutAt(MAN_NUMERALS, n)}
      </text>
      <text x={CX} y={76} fontSize={30} className={red ? styles.inkRedFive : styles.inkMan}>
        萬
      </text>
    </g>
  )
}

function PinGlyph({ n, red }: { n: number; red: boolean }) {
  const ring = red ? styles.inkRedFive : styles.inkPin
  const center = red ? styles.inkRedFive : styles.inkPinCenter
  return (
    <g>
      {layoutAt(PIN_LAYOUTS, n).map(([x, y, r]) => (
        <g key={`${x}-${y}`}>
          <circle cx={x} cy={y} r={r * 0.82} className={ring} fill="none" stroke="currentColor" strokeWidth={r * 0.3} />
          <circle cx={x} cy={y} r={r * 0.32} className={center} fill="currentColor" />
          {n === 1 && <circle cx={x} cy={y} r={r * 0.55} className={ring} fill="none" stroke="currentColor" strokeWidth={1.5} />}
        </g>
      ))}
    </g>
  )
}

function SouGlyph({ n, red }: { n: number; red: boolean }) {
  if (n === 1) return <SouOrnament />
  return (
    <g className={red ? styles.inkRedFive : styles.inkSou}>
      {layoutAt(SOU_LAYOUTS, n).map(([x, y]) => (
        <g key={`${x}-${y}`}>
          <rect
            x={x - STICK_WIDTH / 2}
            y={y - STICK_HEIGHT / 2}
            width={STICK_WIDTH}
            height={STICK_HEIGHT}
            rx={3}
            fill="currentColor"
          />
          <rect x={x - STICK_WIDTH / 2} y={y - 0.75} width={STICK_WIDTH} height={1.5} className={styles.stickNode} />
        </g>
      ))}
    </g>
  )
}

// 1삭은 흔히 새를 그리지만 특정 게임의 그림을 따르지 않으려고 기하 문양(겹마름모 + 꽃잎)으로 대신한다.
function SouOrnament() {
  return (
    <g>
      <g className={styles.inkSou} fill="none" stroke="currentColor" strokeWidth={3}>
        <path d="M32 12 L54 44 L32 76 L10 44 Z" />
        <path d="M32 24 L46 44 L32 64 L18 44 Z" />
      </g>
      <g className={styles.inkSouAccent} fill="currentColor">
        <circle cx={CX} cy={44} r={5} />
        <circle cx={CX} cy={12} r={3} />
        <circle cx={CX} cy={76} r={3} />
        <circle cx={10} cy={44} r={3} />
        <circle cx={54} cy={44} r={3} />
      </g>
    </g>
  )
}

// 백(白)은 실제 패처럼 글자 없이 테두리만 둔다.
function HakuGlyph() {
  return <rect x={13} y={14} width={38} height={60} rx={3} className={styles.inkHaku} fill="none" stroke="currentColor" strokeWidth={3} />
}

function HonorGlyph({ n }: { n: number }) {
  if (n - 1 === HAKU_INDEX) return <HakuGlyph />
  const glyph = layoutAt(HONOR_GLYPHS, n)
  return (
    <text x={CX} y={58} fontSize={40} textAnchor="middle" fill="currentColor" className={`${styles.glyphText} ${glyph.ink}`}>
      {glyph.char}
    </text>
  )
}

/** 앞면 무늬. 빨간 5는 무늬만 빨갛게 그린다. */
export function TileGlyph({ kind, red }: { kind: TileKind; red: boolean }): ReactElement {
  const n = numberOf(kind)
  switch (suitOf(kind)) {
    case 'm':
      return <ManGlyph n={n} red={red} />
    case 'p':
      return <PinGlyph n={n} red={red} />
    case 's':
      return <SouGlyph n={n} red={red} />
    case 'z':
      return <HonorGlyph n={n} />
  }
}
