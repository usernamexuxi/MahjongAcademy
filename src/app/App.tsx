import { HomeScreen } from '../features/home'
import { MatchEndScreen } from '../features/result'
import { TableScreen } from '../features/table'
import { useRouter } from './router'

export function App() {
  const { route, go } = useRouter()
  switch (route.name) {
    case 'home':
      return <HomeScreen onStart={(options) => go({ name: 'table', options })} />
    case 'table':
      return (
        <TableScreen options={route.options} onMatchEnd={(standings) => go({ name: 'matchEnd', standings })} />
      )
    case 'matchEnd':
      return <MatchEndScreen standings={route.standings} onHome={() => go({ name: 'home' })} />
  }
}
