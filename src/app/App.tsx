import type { Standing } from '../engine/game/match'
import { DrillsScreen } from '../features/drills'
import { HomeScreen } from '../features/home'
import { LevelSelectScreen } from '../features/levels'
import { MatchEndScreen } from '../features/result'
import { endedRounds, ReviewScreen, type MatchRecord } from '../features/review'
import { matchOutcome, recordMatchStats, StatsScreen, type StatsLevel } from '../features/stats'
import { HUMAN_SEAT, TableScreen } from '../features/table'
import { TableProcedureScreen } from '../features/tableProcedure'
import { TutorialScreen } from '../features/tutorial'
import { useRouter } from './router'

/** 끝까지 둔 대국만 통계에 더한다. 저장하지 못해도 결과 화면으로는 넘어간다. */
function saveStats(level: StatsLevel, standings: Standing[], record: MatchRecord): void {
  recordMatchStats(matchOutcome({ level, rounds: endedRounds(record), standings, seat: HUMAN_SEAT }))
}

export function App() {
  const { route, go } = useRouter()
  const toLevels = () => go({ name: 'levels' })
  switch (route.name) {
    case 'levels':
      return (
        <LevelSelectScreen
          onTutorial={(level) => go({ name: 'tutorial', level })}
          onDrills={(kinds) => go({ name: 'drills', kinds })}
          onProcedure={() => go({ name: 'tableProcedure' })}
          onMatch={(options, level) => go({ name: 'table', options, level })}
          onFreeMatch={() => go({ name: 'freeMatch' })}
          onStats={() => go({ name: 'stats' })}
        />
      )
    case 'tutorial':
      return <TutorialScreen level={route.level} onBack={toLevels} />
    case 'drills':
      return <DrillsScreen kinds={route.kinds} onBack={toLevels} />
    case 'tableProcedure':
      return <TableProcedureScreen onBack={toLevels} />
    case 'stats':
      return <StatsScreen onBack={toLevels} />
    case 'freeMatch':
      return <HomeScreen onStart={(options) => go({ name: 'table', options, level: 'free' })} onBack={toLevels} />
    case 'table':
      return (
        <TableScreen
          options={route.options}
          onMatchEnd={(standings, record) => {
            saveStats(route.level, standings, record)
            go({ name: 'matchEnd', standings, record })
          }}
        />
      )
    case 'matchEnd':
      return (
        <MatchEndScreen
          standings={route.standings}
          onHome={toLevels}
          onReview={() => go({ name: 'review', standings: route.standings, record: route.record })}
        />
      )
    case 'review':
      return (
        <ReviewScreen
          record={route.record}
          onClose={() => go({ name: 'matchEnd', standings: route.standings, record: route.record })}
        />
      )
  }
}
