import type { Tile, TileKind } from '../../../engine/tiles/tile'
import { ko } from '../../../shared/i18n/ko'
import { TileFace } from '../../../shared/ui/tile/TileFace'
import { groupHand } from '../../../shared/lib/handGroups'
import type { DangerMark } from '../model/handDangers'
import styles from './HandView.module.css'

interface HandViewProps {
  hand: readonly Tile[]
  /** 방금 쯔모한 패. 정렬하지 않고 오른쪽에 띄워 둔다. */
  drawn: Tile | null
  enabledIds: ReadonlySet<number>
  onDiscard(tileId: number): void
  /** 초보 단계: 손 안의 몸통·머리를 묶어 보여 준다(보이기만 다르고 누르는 패는 같다). */
  grouped?: boolean
  /** 코치가 권하는 버릴 패. */
  recommendedId?: number | null
  /** 상급 단계: 패마다 위험도 표지를 달고, 올리거나 고르면 근거를 보여 준다. */
  dangers?: ReadonlyMap<TileKind, DangerMark> | null
}

function byKind(a: Tile, b: Tile): number {
  return a.kind - b.kind || a.id - b.id
}

function tileLabel(tile: Tile): string {
  return tile.red ? `${ko.tile(tile.kind)} ${ko.table.red}` : ko.tile(tile.kind)
}

type TileButtonProps = Pick<HandViewProps, 'enabledIds' | 'onDiscard' | 'recommendedId' | 'dangers'> & { tile: Tile }

function TileButton({ tile, enabledIds, onDiscard, recommendedId, dangers }: TileButtonProps) {
  const danger = dangers?.get(tile.kind)
  const label = danger === undefined ? tileLabel(tile) : ko.defense.tileLabel(tileLabel(tile), danger.text)
  return (
    <button
      type="button"
      className={styles.tileButton}
      aria-label={label}
      title={label}
      disabled={!enabledIds.has(tile.id)}
      onClick={() => onDiscard(tile.id)}
    >
      {danger !== undefined && (
        <span className={styles.dangerBadge} data-tier={danger.tier} aria-hidden="true">
          {ko.defense.badges[danger.tier]}
        </span>
      )}
      <TileFace kind={tile.kind} red={tile.red} size="lg" highlight={tile.id === recommendedId} />
      {danger !== undefined && (
        <span className={styles.dangerReason} aria-hidden="true">
          {danger.text}
        </span>
      )}
    </button>
  )
}

const GROUP_LABEL = { set: ko.teach.handGroups.set, pair: ko.teach.handGroups.pair, rest: null }

export function HandView({ hand, drawn, grouped = false, ...buttons }: HandViewProps) {
  const sorted = hand.filter((tile) => tile.id !== drawn?.id).sort(byKind)
  const drawnItem = drawn !== null && (
    <li key={drawn.id} className={styles.drawn}>
      <TileButton tile={drawn} {...buttons} />
    </li>
  )
  if (!grouped) {
    return (
      <ul className={styles.hand}>
        {sorted.map((tile) => (
          <li key={tile.id}>
            <TileButton tile={tile} {...buttons} />
          </li>
        ))}
        {drawnItem}
      </ul>
    )
  }
  return (
    <ul className={styles.hand}>
      {groupHand(sorted).map((group) => (
        <li key={group.key} className={group.role === 'rest' ? styles.rest : styles.group}>
          <ul className={styles.groupTiles}>
            {group.tiles.map((tile) => (
              <li key={tile.id}>
                <TileButton tile={tile} {...buttons} />
              </li>
            ))}
          </ul>
          {GROUP_LABEL[group.role] !== null && <span className={styles.groupLabel}>{GROUP_LABEL[group.role]}</span>}
        </li>
      ))}
      {drawnItem}
    </ul>
  )
}
