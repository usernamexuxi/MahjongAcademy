import { useState } from 'react'
import { ko } from '../../../shared/i18n/ko'
import buttons from '../../../shared/ui/buttons.module.css'
import { LESSONS } from '../content/lessons'
import type { Lesson } from '../content/types'
import { LessonView } from './LessonView'
import styles from './Tutorial.module.css'

interface TutorialScreenProps {
  onBack(): void
}

export function TutorialScreen({ onBack }: TutorialScreenProps) {
  const [openId, setOpenId] = useState<string | null>(null)
  const index = LESSONS.findIndex((lesson) => lesson.id === openId)
  const lesson = LESSONS[index]
  const nextLesson = LESSONS[index + 1]

  return (
    <main className={styles.screen}>
      <h1 className={styles.title}>{ko.tutorial.heading}</h1>
      {lesson === undefined ? (
        <LessonList onOpen={setOpenId} onBack={onBack} />
      ) : (
        <LessonView
          key={lesson.id}
          lesson={lesson}
          hasNextLesson={nextLesson !== undefined}
          onNextLesson={() => setOpenId(nextLesson?.id ?? null)}
          onList={() => setOpenId(null)}
        />
      )}
    </main>
  )
}

interface LessonListProps {
  onOpen(id: Lesson['id']): void
  onBack(): void
}

function LessonList({ onOpen, onBack }: LessonListProps) {
  const t = ko.tutorial
  return (
    <>
      <p className={styles.intro}>{t.listIntro}</p>
      <ol className={styles.lessonList}>
        {LESSONS.map((lesson, position) => (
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
