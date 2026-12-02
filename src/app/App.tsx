import { ko } from '../shared/i18n/ko'
import styles from './App.module.css'

export function App() {
  return <h1 className={styles.title}>{ko.app.title}</h1>
}
