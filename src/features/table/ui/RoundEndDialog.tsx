import type { MatchState } from '../../../engine/game/match'
import { DrawDialog, ScoreQuizDialog, WinDialog, type RoundEndControls, type ScoreQuizControls } from '../../result'

interface RoundEndDialogProps {
  match: MatchState
  controls: RoundEndControls
  teach: boolean
  /** 결과 창 앞에 점수를 맞혀 볼 차례면 있다. */
  quiz: ScoreQuizControls | null
}

/** 국 결과 창. 화료와 유국은 보여 줄 것이 달라 창을 나누고, 3단계에서 내가 화료했으면 점수부터 맞혀 보게 한다. */
export function RoundEndDialog({ match, controls, teach, quiz }: RoundEndDialogProps) {
  if (match.round.result?.type !== 'win') return <DrawDialog match={match} controls={controls} teach={teach} />
  if (quiz !== null) return <ScoreQuizDialog controls={quiz} />
  return <WinDialog match={match} controls={controls} teach={teach} />
}
