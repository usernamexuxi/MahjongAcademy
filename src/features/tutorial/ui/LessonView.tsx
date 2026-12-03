import { useId } from 'react'
import { ko } from '../../../shared/i18n/ko'
import buttons from '../../../shared/ui/buttons.module.css'
import type { Lesson } from '../content/types'
import { useLessonProgress } from '../model/useLessonProgress'
import { PageView } from './PageView'
import styles from './Tutorial.module.css'

interface LessonViewProps {
  lesson: Lesson
  hasNextLesson: boolean
  /** 묶음의 마지막 레슨을 마쳤을 때 보여 줄 다음 할 일. */
  finalNote: string
  onNextLesson(): void
  onList(): void
}

export function LessonView({ lesson, hasNextLesson, finalNote, onNextLesson, onList }: LessonViewProps) {
  const { progress, page, total, canNext, canPrev, next, prev, markAnswered } = useLessonProgress(lesson)
  const headingId = useId()
  const t = ko.tutorial

  if (progress.finished) {
    return (
      <section className={styles.panel} aria-labelledby={headingId}>
        <h2 id={headingId} className={styles.lessonTitle}>
          {t.finished(lesson.title)}
        </h2>
        {!hasNextLesson && <p>{finalNote}</p>}
        <div className={styles.nav}>
          <button type="button" className={buttons.button} onClick={onList}>
            {t.backToList}
          </button>
          {hasNextLesson && (
            <button type="button" className={`${buttons.button} ${buttons.primary}`} onClick={onNextLesson}>
              {t.nextLesson}
            </button>
          )}
        </div>
      </section>
    )
  }

  return (
    <section className={styles.panel} aria-labelledby={headingId}>
      <header className={styles.lessonHeader}>
        <h2 id={headingId} className={styles.lessonTitle}>
          {lesson.title}
        </h2>
        <span className={styles.pageOf}>{t.pageOf(progress.index + 1, total)}</span>
      </header>
      <div className={styles.page}>
        <PageView key={page.id} page={page} onAnswered={markAnswered} />
      </div>
      <div className={styles.nav}>
        <button type="button" className={buttons.button} onClick={onList}>
          {t.backToList}
        </button>
        <div className={styles.navStep}>
          {/* 공용 버튼에는 비활성 모양이 따로 없어, 첫 장에서는 누를 수 없는 버튼을 두지 않고 숨긴다. */}
          {canPrev && (
            <button type="button" className={buttons.button} onClick={prev}>
              {t.prev}
            </button>
          )}
          <button type="button" className={`${buttons.button} ${buttons.primary}`} disabled={!canNext} onClick={next}>
            {t.next}
          </button>
        </div>
      </div>
    </section>
  )
}
