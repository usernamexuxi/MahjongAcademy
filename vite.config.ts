import react from '@vitejs/plugin-react'
import { defineConfig } from 'vitest/config'

export default defineConfig({
  // Windows 에서 cwd 드라이브 문자가 소문자(c:)이면 vitest 가 모듈을 두 경로로 이중 로드해
  // 테스트가 등록되지 않는다. root 를 명시하면 경로 표기가 한 가지로 정규화된다.
  root: '.',
  plugins: [react()],
  test: {
    include: ['tests/**/*.test.{ts,tsx}'],
  },
})
