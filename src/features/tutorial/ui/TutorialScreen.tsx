import { useState } from 'react'
import { ko } from '../../../shared/i18n/ko'
import buttons from '../../../shared/ui/buttons.module.css'
import { LESSON_SETS, type TutorialLevel } from '../content/lessonSets'
import type { Lesson } from '../content/types'
import { LessonView } from './LessonView'
import styles from './Tutorial.module.css'

interface TutorialScreenProps {
  level: TutorialLevel
  onBack(): void
}

export function TutorialScreen({ level, onBack }: TutorialScreenProps) {
  const lessons = LESSON_SETS[level]
  const [openId, setOpenId] = useState<string | null>(null)
  const index = lessons.findIndex((lesson) => lesson.id === openId)
  const lesson = lessons[index]
  const nextLesson = lessons[index + 1]

  return (
    <main className={styles.screen}>
      <h1 className={styles.title}>{ko.tutorial.heading(level)}</h1>
      {lesson === undefined ? (
        <LessonList lessons={lessons} onOpen={setOpenId} onBack={onBack} />
      ) : (
        <LessonView
          key={lesson.id}
          lesson={lesson}
          hasNextLesson={nextLesson !== undefined}
          finalNote={ko.tutorial.allDone[level]}
          onNextLesson={() => setOpenId(nextLesson?.id ?? null)}
          onList={() => setOpenId(null)}
        />
      )}
    </main>
  )
}

interface LessonListProps {
  lessons: readonly Lesson[]
  onOpen(id: Lesson['id']): void
  onBack(): void
}

function LessonList({ lessons, onOpen, onBack }: LessonListProps) {
  const t = ko.tutorial
  return (
    <>
      <p className={styles.intro}>{t.listIntro}</p>
      <ol className={styles.lessonList}>
        {lessons.map((lesson, position) => (
          <li key={lesson.id} className={styles.lessonItem}>
            <div className={styles.lessonText}>
              <span className={styles.lessonLabel}>{t.lessonLabel(position + 1)}</span>
              <strong>{lesson.title}</strong>
              <span>{lesson.summary}</span>
            </div>
            <button type="button" className={`${buttons.button} ${buttons.primary}`} onClick={() => onOpen(lesson.id)}>
              {t.start}
            </button>
          </li>
        ))}
      </ol>
      <button type="button" className={buttons.button} onClick={onBack}>
        {t.backToLevels}
      </button>
    </>
  )
}
