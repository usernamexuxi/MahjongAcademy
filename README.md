# 리치 마작(立直麻雀) 교육 프로그램

리치 마작을 처음 배우는 사람이 AI 세 명과 한 판을 끝까지 둘 수 있게 만든 연습 게임입니다.
화료·유국이 나면 어떤 역이 몇 판, 부(符)가 어떻게 계산되어 몇 점이 되었는지 풀어서 보여 줍니다.

**바로 해 보기 → <https://usernamexuxi.github.io/MahjongAcademy/>**

| 홈 | 대국 중 |
| --- | --- |
| ![대국 설정 화면](docs/images/home.png) | ![대국 화면에서 리치를 고르는 장면](docs/images/match.png) |
| **화료 풀이** | **대국 종료** |
| ![역·부·점수를 풀어 보여 주는 화료 창](docs/images/win.png) | ![순위와 우마·오카를 반영한 결과](docs/images/match-end.png) |

## 설치해서 쓰기

- **아이패드** — Safari 로 위 주소를 열고 공유 단추 → **홈 화면에 추가**. 한 번 열어 두면 인터넷이 없어도 실행됩니다.
- **Windows PC** — [Releases](https://github.com/usernamexuxi/MahjongAcademy/releases) 에서 `MahjongAcademy-Setup-*.exe` 를 받아 실행합니다.
  코드 서명을 하지 않은 설치 파일이라 **Windows SmartScreen 경고**가 뜰 수 있습니다. 「추가 정보 → 실행」을 누르면 설치됩니다.
- 그냥 브라우저에서 위 주소로 두어도 됩니다.

## 주요 기능

- **규칙** — 한국마작연맹 입문서 기준의 표준 리치 마작. 동풍전·반장전·1국만, 빨간 5(赤ドラ)·쿠이탕 켜고 끄기.
- **AI 3명** — 샹텐 수와 유효패를 따져 패를 버리고, 울기·리치·화료를 스스로 판단합니다.
- **화료·유국 풀이** — 역(役)과 판, 부 계산 항목, 만관 같은 한도, 본장·공탁까지 점수가 나온 과정을 한 창에 보여 줍니다.
- **오프라인 실행** — 설치형 웹앱(서비스 워커)이라 한 번 연 뒤에는 인터넷 없이도 둘 수 있습니다.

## 기술

- **React 19 · TypeScript · Vite · Vitest**, 런타임 의존성은 React 뿐입니다.
- **화면과 분리된 순수 TypeScript 규칙 엔진** — 패산·샹텐·대기·역·부·점수·국 진행이 `src/engine` 에 있고,
  React·DOM·시계·전역 난수를 쓰지 않습니다(난수는 시드 고정). 그래서 같은 시드로 같은 국을 다시 재현할 수 있습니다.
- **Web Worker AI** — AI 의 계산이 화면을 멈추지 않도록 워커에서 돌리고, AI 는 자기에게 보이는 정보(`PlayerView`)만 받습니다.
- **서비스 워커** — 빌드 결과 전체를 미리 담아 두는 오프라인 캐시. 배포 경로에 묶이지 않도록 상대 경로로 동작합니다.
- **PC 설치판** — 같은 빌드 결과를 Electron 으로 감싸 NSIS 설치 파일로 냅니다.

## 품질

- 규칙 엔진의 단위 시험(샹텐·대기·역·부·점수·후리텐·동시 선언·패산 끝 처리 등).
- 무작위 봇과 AI 끼리 대국을 대량으로 돌려 점수 합·패 수 같은 **불변식이 깨지지 않는지** 검사하는 시뮬레이션 시험.
- 배포는 타입 검사·린트·시험·빌드를 통과한 `dist/` 를 `gh-pages` 브랜치에 올려 GitHub Pages 로 내보냅니다.

## 폴더 구조

```text
src/
  engine/    규칙 엔진 (tiles · hand · yaku · scoring · game · rules)
  ai/        AI 판단과 Web Worker
  features/  화면 단위 기능 (home · table · result)
  shared/    공용 UI · 문구(i18n) · 유틸
  app/       앱 진입점 · 화면 전환 · 서비스 워커 등록
tests/       엔진 · AI · 화면 시험
electron/    PC 설치판 진입점
build/       서비스 워커 사전 캐시 빌드 플러그인
```

## 로컬에서 실행

```bash
npm ci
npm run dev        # 개발 서버
npm test           # 시험 전체
npm run dist:win   # Windows 설치 파일 (release/ 에 생성)
```

## 앞으로

1차는 규칙 엔진과 기본 대국까지입니다. 2차에서는 둔 수를 되짚어 주는 **코치·복기**, 3차에서는 처음 배우는 사람을 위한
**튜토리얼과 문제집**(대기 맞히기·점수 계산 연습), 4차에서는 더 깊은 수비와 형세 판단을 하는 **고급 AI** 를 붙일 계획입니다.

---

만든 사람: [usernamexuxi](https://github.com/usernamexuxi)
