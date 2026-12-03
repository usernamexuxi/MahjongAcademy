import type { LessonPage } from '../content/types'
import { ExplainView } from './ExplainView'
import { CompleteQuestionView } from './questions/CompleteQuestionView'
import { NameTileQuestionView } from './questions/NameTileQuestionView'
import { PickSetQuestionView } from './questions/PickSetQuestionView'
import { WaitsQuestionView } from './questions/WaitsQuestionView'
import { WinTypeQuestionView } from './questions/WinTypeQuestionView'

interface PageViewProps {
  page: LessonPage
  onAnswered(): void
}

export function PageView({ page, onAnswered }: PageViewProps) {
  switch (page.kind) {
    case 'explain':
      return <ExplainView page={page} />
    case 'nameTile':
      return <NameTileQuestionView question={page} onAnswered={onAnswered} />
    case 'pickSet':
      return <PickSetQuestionView question={page} onAnswered={onAnswered} />
    case 'complete':
      return <CompleteQuestionView question={page} onAnswered={onAnswered} />
    case 'waits':
      return <WaitsQuestionView question={page} onAnswered={onAnswered} />
    case 'winType':
      return <WinTypeQuestionView question={page} onAnswered={onAnswered} />
  }
}
