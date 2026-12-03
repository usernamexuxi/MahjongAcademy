import type { LessonPage } from '../content/types'
import { ExplainView } from './ExplainView'
import { ButtonQuestionView } from './questions/ButtonQuestionView'
import { CallQuestionView } from './questions/CallQuestionView'
import { CanWinQuestionView } from './questions/CanWinQuestionView'
import { CompleteQuestionView } from './questions/CompleteQuestionView'
import { DoraQuestionView } from './questions/DoraQuestionView'
import { FuritenQuestionView } from './questions/FuritenQuestionView'
import { HandCountQuestionView } from './questions/HandCountQuestionView'
import { NextTurnQuestionView } from './questions/NextTurnQuestionView'
import { NameTileQuestionView } from './questions/NameTileQuestionView'
import { PickSetQuestionView } from './questions/PickSetQuestionView'
import { PickYakuQuestionView } from './questions/PickYakuQuestionView'
import { PriorityQuestionView } from './questions/PriorityQuestionView'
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
    case 'call':
      return <CallQuestionView question={page} onAnswered={onAnswered} />
    case 'canWin':
      return <CanWinQuestionView question={page} onAnswered={onAnswered} />
    case 'pickYaku':
      return <PickYakuQuestionView question={page} onAnswered={onAnswered} />
    case 'furiten':
      return <FuritenQuestionView question={page} onAnswered={onAnswered} />
    case 'handCount':
      return <HandCountQuestionView question={page} onAnswered={onAnswered} />
    case 'nextTurn':
      return <NextTurnQuestionView question={page} onAnswered={onAnswered} />
    case 'button':
      return <ButtonQuestionView question={page} onAnswered={onAnswered} />
    case 'dora':
      return <DoraQuestionView question={page} onAnswered={onAnswered} />
    case 'priority':
      return <PriorityQuestionView question={page} onAnswered={onAnswered} />
  }
}
