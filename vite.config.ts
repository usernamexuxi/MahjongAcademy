import react from '@vitejs/plugin-react'
import { defineConfig } from 'vitest/config'
import { serviceWorkerPrecache } from './build/serviceWorkerPlugin.ts'

export default defineConfig({
  // Windows 에서 cwd 드라이브 문자가 소문자(c:)이면 vitest 가 모듈을 두 경로로 이중 로드해
  // 테스트가 등록되지 않는다. root 를 명시하면 경로 표기가 한 가지로 정규화된다.
  root: '.',
  // 배포 경로(https://<user>.github.io/<저장소>/)의 저장소 이름이 아직 정해지지 않았다.
  // 상대 기준이면 어느 경로에 올려도 자산·매니페스트·서비스 워커 범위가 index.html 위치를 따라가
  // 이름이 정해진 뒤에도 고칠 필요가 없다. 화면 전환이 주소를 쓰지 않아(router.ts) 하위 경로 문제도 없다.
  base: './',
  plugins: [react(), serviceWorkerPrecache()],
  test: {
    include: ['tests/**/*.test.{ts,tsx}'],
  },
})
