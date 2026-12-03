import { DrillsScreen } from '../features/drills'
import { HomeScreen } from '../features/home'
import { LevelSelectScreen } from '../features/levels'
import { MatchEndScreen } from '../features/result'
import { TableScreen } from '../features/table'
import { TutorialScreen } from '../features/tutorial'
import { useRouter } from './router'

export function App() {
  const { route, go } = useRouter()
  const toLevels = () => go({ name: 'levels' })
  switch (route.name) {
    case 'levels':
      return (
        <LevelSelectScreen
          onTutorial={(level) => go({ name: 'tutorial', level })}
          onDrills={() => go({ name: 'drills' })}
          onMatch={(options) => go({ name: 'table', options })}
          onFreeMatch={() => go({ name: 'freeMatch' })}
        />
      )
    case 'tutorial':
      return <TutorialScreen level={route.level} onBack={toLevels} />
    case 'drills':
      return <DrillsScreen onBack={toLevels} />
    case 'freeMatch':
      return <HomeScreen onStart={(options) => go({ name: 'table', options })} onBack={toLevels} />
    case 'table':
      return (
        <TableScreen options={route.options} onMatchEnd={(standings) => go({ name: 'matchEnd', standings })} />
      )
    case 'matchEnd':
      return <MatchEndScreen standings={route.standings} onHome={toLevels} />
  }
}
