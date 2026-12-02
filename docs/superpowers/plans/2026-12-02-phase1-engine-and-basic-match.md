# 1차: 규칙 엔진 · 점수 · 기본 AI 대국 Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** 리치마작 4인 대국(1국/동풍전/반장전)을 보통 강도 AI 3명과 끝까지 둘 수 있고, 화료하면 역·부·판·점수 풀이가 나오는 웹 게임을 만든다.

**Architecture:** 규칙·점수·진행은 React를 모르는 순수 TypeScript 엔진(`src/engine`)이 맡고, 한 국은 `(상태, 행동) → 새 상태` 리듀서로 진행한다. AI(`src/ai`)는 공개 정보만 담긴 `PlayerView`를 받아 Web Worker에서 행동을 고른다. 화면(`src/features`)은 엔진 상태를 그리기만 한다.

**Tech Stack:** TypeScript 5, React 18, Vite, Vitest, ESLint(typescript-eslint, react-hooks), CSS Modules + CSS 변수 토큰. 그 밖의 라이브러리 금지.

**Spec:** `docs/superpowers/specs/2026-12-02-riichi-mahjong-learning-design.md` (§4 구조, §6 규칙 표, §7 대국 화면, §8 검증, §9 1차 범위)

## Global Constraints

- 의존성은 React, React DOM, TypeScript, Vite, Vitest, ESLint(+typescript-eslint, eslint-plugin-react-hooks)만. 나머지는 사용자 승인 후.
- TypeScript `strict: true`. `any`·`@ts-ignore` 금지.
- 컴포넌트 150줄, 훅 100줄, 함수 인자 4개, 중첩 3단 이하.
- 인라인 스타일 금지. 색·간격·글꼴은 `src/styles/tokens.css`의 CSS 변수만 쓴다. 리스트 `key`에 배열 인덱스 금지(패는 `Tile.id`).
- `src/engine`은 React·DOM·`Math.random`·`Date`를 import하거나 쓰지 않는다. 난수는 시드 고정 RNG만.
- `src/ai`는 `GameState`/`RoundState`를 import하지 않는다. `PlayerView`만 받는다.
- 화면 문구·역 이름은 `src/shared/i18n/ko.ts` 한 곳에. 용어는 실제 테이블 용어 + 한자. 예) `리치(立直)`, `탕야오(断幺九)`.
- 주석은 "왜"만, 한국어. 주석 처리된 코드·해소 조건 없는 TODO 금지.
- 규칙 값은 spec §6 표 그대로(`STANDARD_RULES`). 이 계획에서 새로 정한 규칙 없음.
- git 커밋은 이 저장소 로컬 설정의 **개인** 이름·메일로만. 전역 설정의 회사 메일로 커밋 금지.

## Review Focus

1. **후리텐**: 자기 대기패를 버린 적이 있거나, 같은 순번에 대기패를 넘겼거나, 리치 후 대기패를 넘긴 뒤 론하려는 경우 → 론 버튼이 나오지 않아야 한다. (Task 7 테스트)
2. **여러 해석이 가능한 화료형**: `111222333m`처럼 슌쯔 셋으로도, 커쯔 셋으로도 볼 수 있는 패 → 점수가 가장 높은 해석을 골라야 한다. (Task 6 테스트)
3. **역 없는 화료**: 역 없이 텐파이한 패, 쿠이탕을 끈 상태에서 울어서 만든 탕야오 → 화료 버튼이 나오지 않아야 하고, 엔진이 `null`을 돌려줘야 한다. (Task 4·6 테스트)
4. **패산 끝의 깡**: 남은 쯔모 패가 0장일 때(해저 패를 쯔모한 뒤) 깡 → 선택지에 없어야 한다. 패산 끝에서 퐁 → 다음 타패 후 황패유국이 정상 처리돼야 한다. (Task 8 테스트)
5. **동시 선언**: 한 타패에 론과 퐁이 함께 걸리면 론이 이긴다. 두 명이 론하면 둘 다 화료하고, 본장·공탁은 방총자에서 가까운 사람만 받는다. 세 명이면 유국. (Task 8 테스트)

---

## 파일 구조

```
src/
 ├─ engine/
 │   ├─ tiles/   tile.ts · notation.ts · rng.ts · wall.ts
 │   ├─ hand/    counts.ts · decompose.ts · shanten.ts · waits.ts
 │   ├─ rules/   ruleset.ts
 │   ├─ yaku/    types.ts · context.ts · registry.ts · common.ts · yakuhai.ts · situational.ts
 │   │           · sets.ts · flush.ts · terminals.ts · yakuman.ts
 │   ├─ scoring/ fu.ts · points.ts · evaluate.ts
 │   └─ game/    types.ts · round.ts · roundSetup.ts · draw.ts · calls.ts · furiten.ts · abortive.ts
 │               · settle.ts · match.ts · view.ts · legal.ts
 ├─ ai/          eval.ts · normal.ts · worker.ts · client.ts
 ├─ features/
 │   ├─ home/    ui/HomeScreen.tsx · model/matchOptions.ts
 │   ├─ table/   ui/(TableScreen · HandView · Pond · MeldRow · CenterPanel · ActionBar).tsx · model/(useMatch · useAiTurns).ts
 │   └─ result/  ui/(WinDialog · DrawDialog · MatchEndScreen).tsx
 ├─ shared/      ui/tile/TileFace.tsx · ui/tile/glyphs.tsx · i18n/ko.ts
 ├─ app/         App.tsx · router.ts · main.tsx
 └─ styles/      tokens.css · global.css
tests/engine/…  (src 구조를 그대로 따른다)
```

역 파일은 spec §4의 "역 하나 = 파일 하나" 대신 성격별 묶음 파일 7개로 둔다. 역 하나가 10~20줄이라 40개 파일은 오히려 찾기 어렵다. 등록 표(`registry.ts`) 방식은 그대로다.

---

### Task 1: 프로젝트 뼈대

**Files:**
- Create: `package.json`, `tsconfig.json`, `vite.config.ts`, `eslint.config.js`, `.gitignore`, `index.html`, `src/app/main.tsx`, `src/app/App.tsx`, `src/styles/tokens.css`, `src/styles/global.css`, `tests/smoke.test.ts`

**Interfaces:**
- Produces: npm 스크립트 `dev`, `build`(= `tsc -b && vite build`), `test`(= `vitest run`), `lint`(= `eslint .`), `typecheck`(= `tsc --noEmit`)

- [ ] **Step 1: 사용자에게 개인 git 이름·메일을 묻는다.** 개인 GitHub 메일이나 `아이디@users.noreply.github.com`. 답을 받기 전에는 커밋하지 않는다.
- [ ] **Step 2: `git init` 후 로컬 설정.** `git config user.name "<개인 이름>"`, `git config user.email "<개인 메일>"`. 확인: `git config user.email` 출력이 회사 도메인이 아니다.
- [ ] **Step 3: Vite React-TS 뼈대 생성 + Vitest·ESLint 설치.** `npm create vite@latest . -- --template react-ts`, 그 뒤 `npm i -D vitest eslint typescript-eslint eslint-plugin-react-hooks`. tsconfig는 `strict: true`, `noUncheckedIndexedAccess: true`.
- [ ] **Step 4: `tests/smoke.test.ts`** — `expect(1 + 1).toBe(2)`.
- [ ] **Step 5: `tokens.css`** — 테이블 바탕·패 바탕·패 테두리·강조·텍스트 색, 간격 4단계, 글꼴 크기 4단계, 패 너비·높이를 변수로 정의한다. `App.tsx`는 제목 한 줄만 그린다.
- [ ] **Step 6: 확인.** `npm run typecheck && npm run lint && npm test && npm run build` → 모두 성공.
- [ ] **Step 7: 커밋** `chore: 프로젝트 뼈대 (Vite·React·TS·Vitest·ESLint)`

---

### Task 2: 패 · 표기 · 난수 · 패산

**Files:**
- Create: `src/engine/tiles/tile.ts`, `notation.ts`, `rng.ts`, `wall.ts`, `src/engine/rules/ruleset.ts`
- Test: `tests/engine/tiles/notation.test.ts`, `rng.test.ts`, `wall.test.ts`

**Interfaces:**
- Produces:
  - `type TileKind = number` (0–8 만, 9–17 통, 18–26 삭, 27 동 28 남 29 서 30 북, 31 백 32 발 33 중)
  - `interface Tile { id: number /*0–135*/; kind: TileKind; red: boolean }`
  - `suitOf(k): 'm'|'p'|'s'|'z'`, `numberOf(k): number` (자패는 1–7), `isHonor(k)`, `isTerminal(k)`, `isYaochu(k)`, `doraOf(indicator: TileKind): TileKind`
  - `parseKinds(s: string): TileKind[]` — `"123m0p77z"`, `0`=빨간 5(kind는 5로)
  - `parseTiles(s: string): Tile[]` — 같은 표기, 같은 kind는 id를 앞에서부터 배정, `0`은 `red: true`
  - `createRng(seed: number): () => number` (mulberry32, [0,1))
  - `shuffle<T>(items: readonly T[], rng): T[]`
  - `interface Wall { live: Tile[]; dead: Tile[] /*14장*/; doraIndicatorCount: number }`
  - `buildWall(rules: RuleSet, seed: number): Wall`
  - `interface RuleSet { length: 'single'|'east'|'south'; redFives: 0|3; kuitan: boolean; startPoints: 25000; returnPoints: 30000; uma: readonly [20,10,-10,-20]; honbaPoints: 300; riichiStick: 1000; notenPenalty: 3000; tripleRonAbort: true; kiriageMangan: false; kazoeYakuman: true; multipleYakuman: true; nagashiMangan: true; tobi: true; agariyame: true; doubleWindPairFu: 2 }`
  - `STANDARD_RULES: RuleSet` (length `'south'`, redFives 3, kuitan true)

- [ ] **Step 1: 실패하는 테스트**
  - `parseKinds("19m19p19s1234567z")` → `[0,8,9,17,18,26,27,28,29,30,31,32,33]`
  - `parseTiles("0m5m")` → 첫 패 `red: true`, 둘 다 `kind 4`, id가 서로 다르다
  - `doraOf(8)`(9만) → `0`, `doraOf(30)`(북) → `27`, `doraOf(33)`(중) → `31`
  - `createRng(42)`를 두 번 만들어 10개씩 뽑으면 같은 수열
  - `buildWall(STANDARD_RULES, 1)`: live+dead 136장, id 중복 없음, kind별 4장, `red`는 kind 4·13·22에 한 장씩. 같은 시드 → 같은 순서, 다른 시드 → 다른 순서
  - `redFives: 0`이면 `red` 0장
- [ ] **Step 2: 실행해 실패 확인** `npx vitest run tests/engine/tiles` → FAIL
- [ ] **Step 3: 구현**
- [ ] **Step 4: 실행해 통과 확인** → PASS
- [ ] **Step 5: 커밋** `feat(engine): 패·표기·시드 난수·패산`

---

### Task 3: 손패 분석 — 분해 · 샹텐 · 대기 · 유효패

**Files:**
- Create: `src/engine/hand/counts.ts`, `decompose.ts`, `shanten.ts`, `waits.ts`
- Test: `tests/engine/hand/shanten.test.ts`, `decompose.test.ts`, `waits.test.ts`

**Interfaces:**
- Consumes: `TileKind`, `parseKinds`
- Produces:
  - `type Counts = number[]` (길이 34). `toCounts(kinds: readonly TileKind[]): Counts`
  - `type Block = { type: 'shuntsu'|'koutsu'; first: TileKind }`
  - `interface Decomposition { pair: TileKind; blocks: Block[] }` (닫힌 손 부분만, 울음은 따로)
  - `decomposeStandard(counts: Counts): Decomposition[]` — 가능한 모든 분해, 중복 없음
  - `isChiitoi(counts)`, `isKokushi(counts)`
  - `shanten(counts: Counts, meldCount: number): { standard: number; chiitoi: number; kokushi: number; min: number }` — 울음이 있으면 chiitoi·kokushi는 `Infinity`
  - `waits(counts13: Counts, meldCount: number): TileKind[]` — 오름차순. 손에 이미 4장 있는 kind는 제외
  - `ukeire(counts: Counts, meldCount: number, visible: Counts): { kind: TileKind; remaining: number }[]` — 샹텐을 줄이는 kind와 남은 장수(4 − 손 − 보이는 패)

- [ ] **Step 1: 실패하는 테스트**
  - `shanten(toCounts(parseKinds("123456789m1234p")),0).min` → 0, `waits` → `[9,12]`(1통·4통)
  - `"1112345678999m"` → `waits` = `[0..8]`
  - `"19m19p19s1234567z"` → `kokushi` 0, `waits` 13종
  - `"1122m3344p5566s7z"` → `chiitoi` 0, `waits` = `[33]`
  - `"123m456p789s1234z"` → `standard` 2
  - 14장 완성형 `"123m456p789s11122z"` → `min` −1
  - `decomposeStandard("111222333m456p77s")` → 길이 2(커쯔 셋 / 슌쯔 셋)
  - 울음 1개 + 손 10장: `shanten(toCounts(parseKinds("123m456p78s11z")), 1).standard` → 0, `waits` → `[23, 26]`(6삭·9삭)
- [ ] **Step 2: 실패 확인** `npx vitest run tests/engine/hand` → FAIL
- [ ] **Step 3: 구현** — 일반형 샹텐은 몸통·탑쯔를 재귀로 빼며 `8 − 2×몸통 − 탑쯔 − 머리` 최솟값(몸통+탑쯔 ≤ 4 − 울음 수 제한). 분해는 가장 작은 kind부터 커쯔/슌쯔를 시도하는 백트래킹.
- [ ] **Step 4: 통과 확인** → PASS
- [ ] **Step 5: 커밋** `feat(engine): 손패 분해·샹텐·대기·유효패`

---

### Task 4: 역 판정 기반 + 1·2판 일반역

**Files:**
- Create: `src/engine/yaku/types.ts`, `context.ts`, `registry.ts`, `common.ts`(리치·더블리치·이펫츠·멘젠쯔모·탕야오·핑후·이페코), `yakuhai.ts`(자풍·장풍·백·발·중), `situational.ts`(해저·하저·영상개화·창깡), `src/shared/i18n/ko.ts`(역 이름부터 시작)
- Test: `tests/engine/yaku/common.test.ts`, `yakuhai.test.ts`, `situational.test.ts`

**Interfaces:**
- Consumes: `Decomposition`, `Counts`, `RuleSet`
- Produces:
  - `interface Meld { type: 'chi'|'pon'|'minkan'|'ankan'|'kakan'; tiles: Tile[]; calledFrom: Seat | null }` (`Seat = 0|1|2|3`, `src/engine/game/types.ts`에 둔다)
  - `type WinShape = { kind: 'standard'; decomposition: Decomposition; winBlockIndex: number | 'pair' } | { kind: 'chiitoi' } | { kind: 'kokushi' }` — `winBlockIndex`는 화료패가 들어간 자리(부·핑후·안커 판정용)
  - `interface WinContext { shape: WinShape; closedCounts: Counts /*화료패 포함*/; melds: Meld[]; winTile: TileKind; isTsumo: boolean; seatWind: TileKind; roundWind: TileKind; riichi: 'none'|'riichi'|'double'; ippatsu: boolean; haitei: boolean; houtei: boolean; rinshan: boolean; chankan: boolean; firstTurnTsumo: boolean /*천화·지화*/; isDealer: boolean; rules: RuleSet }`
  - `interface YakuDef { id: YakuId; han: number; openHan: number | null /*null=멘젠 한정*/; yakuman?: 1|2; detect(ctx: WinContext): boolean | number /*역패는 개수*/ }`
  - `YAKU_REGISTRY: readonly YakuDef[]`, `detectYaku(ctx): { id: YakuId; han: number; yakuman: number }[]` — 역만이 하나라도 있으면 역만만 돌려준다
  - `ko.yaku[id]: string` — 예 `'탕야오(断幺九)'`
- [ ] **Step 1: 실패하는 테스트** — 역마다 성립 1개 이상 + 불성립 1개 이상. 반드시 포함:
  - 핑후: `"234m567p345s6799s"`에 `8s` 론(양면) → 성립. `"234m567p345s67s55z"`(머리가 백)에 `8s` 론 → 불성립. `"234m567p345s79s99s"`에 `8s` 론(간짱) → 불성립
  - 탕야오: 울음 있고 `rules.kuitan=false` → 불성립, `true` → 1판
  - 이페코: 울음 있으면 불성립
  - 역패: 중 커쯔 → 1, 자풍=장풍(동장 동가) 동 커쯔 → 2
  - 해저: `haitei && isTsumo` → 1, `haitei && !isTsumo` → 불성립(하저로만)
  - `detectYaku`가 역 없는 패에 `[]`를 돌려준다
- [ ] **Step 2: 실패 확인** → FAIL
- [ ] **Step 3: 구현** — 역 정의는 데이터 + `detect` 함수. 판수 출처는 spec §6 기본 규칙(일반 리치 역표).
- [ ] **Step 4: 통과 확인** → PASS
- [ ] **Step 5: 커밋** `feat(engine): 역 판정 기반과 1판 역`

---

### Task 5: 나머지 역 — 몸통·염색·요구패·역만

**Files:**
- Create: `src/engine/yaku/sets.ts`(삼색동순·삼색동각·일기통관·삼암각·삼깡쯔·또이또이·량페코·치또이쯔), `flush.ts`(혼일색·청일색), `terminals.ts`(찬타·준찬타·혼노두·소삼원), `yakuman.ts`(국사무쌍·스안커·대삼원·소사희·대사희·자일색·청노두·녹일색·구련보등·스깡쯔·천화·지화)
- Modify: `src/engine/yaku/registry.ts`, `src/shared/i18n/ko.ts`
- Test: `tests/engine/yaku/sets.test.ts`, `flush.test.ts`, `terminals.test.ts`, `yakuman.test.ts`

**Interfaces:**
- Consumes/Produces: Task 4의 `YakuDef`, `detectYaku` 그대로
- [ ] **Step 1: 실패하는 테스트** — 역마다 성립·불성립 각 1개 이상. 반드시 포함:
  - 판수: 일기통관 2/울음 1, 혼일색 3/2, 청일색 6/5, 찬타 2/1, 준찬타 3/2, 량페코 3(멘젠)
  - 삼암각: 셋째 커쯔를 **론으로** 완성 → 불성립(밍커), 쯔모 → 성립
  - 스안커: 쯔모 → 역만 1. 단기 대기도 1(더블 아님, spec §6)
  - 국사무쌍 13면 대기도 역만 1
  - 대삼원 + 자일색 → `yakuman` 합 2 (`multipleYakuman: true`)
  - 청일색과 혼일색이 동시에 잡히지 않는다(청일색이 이긴다). 준찬타와 찬타도 마찬가지. 량페코와 이페코도 마찬가지
- [ ] **Step 2: 실패 확인** → FAIL
- [ ] **Step 3: 구현** — 상위 역이 하위 역을 지우는 관계는 `registry.ts`의 `SUPERSEDES: Record<YakuId, YakuId[]>` 표 한 곳에 둔다.
- [ ] **Step 4: 통과 확인** → PASS
- [ ] **Step 5: 커밋** `feat(engine): 나머지 역과 역만`

---

### Task 6: 부 · 점수 · 지불 · 최고 해석 선택

**Files:**
- Create: `src/engine/scoring/fu.ts`, `points.ts`, `evaluate.ts`
- Test: `tests/engine/scoring/points.test.ts`, `fu.test.ts`, `evaluate.test.ts`

**Interfaces:**
- Consumes: `WinContext`, `detectYaku`, `decomposeStandard`, `isChiitoi`, `isKokushi`
- Produces:
  - `calcFu(ctx: WinContext, yakuIds: YakuId[]): { total: number; items: { label: FuLabel; fu: number }[] }`
  - `basePoints(han: number, fu: number, rules: RuleSet): { base: number; limit: LimitName | null }` — `LimitName = 'mangan'|'haneman'|'baiman'|'sanbaiman'|'yakuman'`
  - `interface PaymentInput { base: number; isDealer: boolean; isTsumo: boolean; winner: Seat; dealer: Seat; discarder: Seat | null; honba: number; liable: Seat | null }`
  - `payments(p: PaymentInput): Record<Seat, number>` — 받는 쪽 +, 내는 쪽 −, 합 0. 공탁은 포함하지 않는다(Task 8 `settle`이 더함)
  - `interface WinInput { closedTiles: Tile[] /*화료패 포함*/; melds: Meld[]; winTile: Tile; doraIndicators: TileKind[]; uraIndicators: TileKind[]; situation: Omit<WinContext,'shape'|'closedCounts'|'melds'|'winTile'|'rules'>; rules: RuleSet }`
  - `interface ScoreResult { yaku: { id: YakuId; han: number }[]; dora: number; uraDora: number; redDora: number; han: number; fu: number; fuItems: …; limit: LimitName | null; yakumanCount: number; base: number }`
  - `evaluateWin(input: WinInput): ScoreResult | null` — 역(도라 제외)이 없으면 `null`. 모든 분해 × 화료패 위치 중 `base`가 가장 크고, 같으면 판이 큰 것
- [ ] **Step 1: 실패하는 테스트** — 점수표(spec §6, 키리아게 없음):
  - 자식 론: 1판30부 1000, 2판30부 2000, 3판30부 3900, 4판30부 7700, 1판40부 1300, 3판60부 7700, 4판40부 8000(만관), 2판25부 1600, 6판 12000, 8판 16000, 11판 24000, 13판 32000(헤아림 역만)
  - 친 론: 1판30부 1500, 3판30부 5800, 4판30부 11600, 역만 48000
  - 자식 쯔모: 1판30부 → 친 500·자식 300 / 2판20부 → 친 700·자식 400
  - 친 쯔모: 4판30부 → 각 3900
  - 본장 2: 론 +600(방총자만), 쯔모 각 +200
  - 책임지불(`liable` 지정): 대삼원 쯔모 → 책임자가 전액, 론 → 방총자·책임자가 반씩
  - 부: 핑후 쯔모 20, 핑후 론 30, 치또이 25, 울음 20부형 론 30, 멘젠 론 간짱 단순패 몸통만 → 20+10+2 = 32 → 40
  - 최고 해석: `"111222333m456p77s"`(멘젠, `3m` 쯔모) → 결과에 삼암각 포함
  - `evaluateWin`이 역 없는 텐파이 완성(도라 3장만) → `null`
  - 빨간 5 2장 → `redDora` 2
- [ ] **Step 2: 실패 확인** → FAIL
- [ ] **Step 3: 구현** — `base = fu × 2^(han+2)`, 만관 상한 2000, 5판 2000 / 6–7판 3000 / 8–10판 4000 / 11–12판 6000 / 13판 이상·역만 8000×역만 수. 지불은 100점 단위 올림.
- [ ] **Step 4: 통과 확인** → PASS
- [ ] **Step 5: 커밋** `feat(engine): 부·점수·지불 계산`

---

### Task 7: 한 국 진행 I — 배패 · 쯔모 · 타패 · 리치 · 화료 · 후리텐 · 황패유국

**Files:**
- Create: `src/engine/game/types.ts`, `roundSetup.ts`, `round.ts`, `draw.ts`, `furiten.ts`, `legal.ts`
- Test: `tests/engine/game/round.basic.test.ts`, `furiten.test.ts`, `exhaustive.test.ts`

**Interfaces:**
- Consumes: `Wall`, `buildWall`, `evaluateWin`, `waits`, `shanten`
- Produces:
  - `type Seat = 0|1|2|3` (0 = 사람)
  - `interface RoundConfig { rules: RuleSet; seed: number; roundWind: TileKind; dealer: Seat; honba: number; riichiSticks: number; scores: Record<Seat, number>; preset?: { hands: Record<Seat, string>; draws: string; deadWall?: string } }` — `preset`은 테스트·튜토리얼용. `parseTiles` 표기
  - `interface RoundState { phase: 'awaitDiscard'|'awaitCall'|'ended'; turn: Seat; players: Record<Seat, PlayerState>; wall: Wall; lastDiscard: { seat: Seat; tile: Tile } | null; pendingCalls: …; result: RoundResult | null; log: RoundAction[] }`
  - `interface PlayerState { hand: Tile[]; melds: Meld[]; pond: { tile: Tile; called: boolean; riichi: boolean }[]; riichi: 'none'|'riichi'|'double'; ippatsu: boolean; furiten: { permanent: boolean; temporary: boolean; riichi: boolean } }`
  - `type RoundAction = { seat: Seat } & ({ type: 'discard'; tileId: number; riichi: boolean } | { type: 'tsumo' } | { type: 'ron' } | { type: 'pass' } | { type: 'chi'; tileIds: [number, number] } | { type: 'pon' } | { type: 'daiminkan' } | { type: 'ankan'; kind: TileKind } | { type: 'kakan'; kind: TileKind } | { type: 'kyuushu' })`
  - `type RoundResult = { type: 'win'; wins: { seat: Seat; from: Seat | null; score: ScoreResult; uraIndicators: TileKind[] }[]; deltas: Record<Seat, number> } | { type: 'exhaustive'; tenpai: Seat[]; nagashi: Seat[]; deltas: Record<Seat, number> } | { type: 'abortive'; reason: 'kyuushu'|'suufon'|'suukan'|'suucha'|'tripleRon'; deltas: Record<Seat, 0> }`
  - `createRound(config: RoundConfig): RoundState` — 친이 14장으로 시작
  - `applyAction(state: RoundState, action: RoundAction): RoundState` — 불법 행동이면 `IllegalActionError`를 던진다(엔진 계약 위반이므로 조용히 무시하지 않는다)
  - `legalActions(state: RoundState, seat: Seat): RoundAction[]`
  - `isFuriten(state, seat): boolean`
- [ ] **Step 1: 실패하는 테스트** (`preset` 사용)
  - 친이 타패하면 `turn`이 다음 자리, 그 자리 손이 14장
  - 멘젠 텐파이 + 1,000점 이상일 때만 `discard{riichi:true}` 합법. 리치 후 손패 교체 불가(쯔모한 패만 버림), 점수 −1000·공탁 +1
  - 리치 직후 한 바퀴 안 쯔모 → 이펫츠 포함. 그 사이 누가 울면 이펫츠 소멸
  - 쯔모 화료 → `result.type 'win'`, `deltas` 합 + 공탁 반영 = 0
  - **Review Focus 1**: (a) 자기 버림패에 대기패 있음 → 론 불가, 쯔모는 가능 (b) 같은 순번에 론 가능 패를 넘김 → 자기 다음 쯔모 전까지 론 불가 (c) 리치 후 넘김 → 그 국 끝까지 론 불가
  - **Review Focus 3**: 역 없는 텐파이에서 대기패가 나와도 `legalActions`에 `ron`/`tsumo`가 없다
  - 패산 소진 → `exhaustive`, 텐파이 1명이면 +3000/−1000×3, 2명 +1500×2/−1500×2, 0·4명 0
  - 유국만관: 버림패가 전부 요구패이고 울림당하지 않음 → 만관 쯔모만큼 지불
- [ ] **Step 2: 실패 확인** → FAIL
- [ ] **Step 3: 구현** — `round.ts`는 행동 종류별로 `draw.ts`·`furiten.ts`의 순수 함수에 맡겨 300줄 이하로 유지한다. 해저·하저·천화·지화 플래그는 여기서 `WinContext.situation`에 채운다.
- [ ] **Step 4: 통과 확인** → PASS
- [ ] **Step 5: 커밋** `feat(engine): 한 국 진행(쯔모·타패·리치·화료·후리텐·황패유국)`

---

### Task 8: 한 국 진행 II — 울음 · 깡 · 우선순위 · 도중유국 · 정산

**Files:**
- Create: `src/engine/game/calls.ts`, `abortive.ts`, `settle.ts`
- Modify: `src/engine/game/round.ts`, `legal.ts`
- Test: `tests/engine/game/calls.test.ts`, `kan.test.ts`, `abortive.test.ts`, `settle.test.ts`

**Interfaces:**
- Consumes: Task 7 전부
- Produces:
  - `callOptions(state, seat): RoundAction[]` — 치는 다음 자리만, 빨간 5 포함/미포함을 별개 선택지로
  - `resolveCalls(responses: Partial<Record<Seat, RoundAction>>, discarder: Seat): RoundAction[]` — 론 > 퐁·깡 > 치. 론이 여럿이면 전부(3명이면 유국)
  - `settle(state: RoundState, wins: …): Record<Seat, number>` — `payments` 결과 + 본장 + 공탁. 더블론의 본장·공탁은 방총자에게서 순서상 가장 가까운 화료자만(아타마하네)
  - `liableSeat(melds: Meld[], yakuIds: YakuId[]): Seat | null` — 대삼원(삼원패 셋째 울음)·대사희(풍패 넷째 울음)를 준 사람
- [ ] **Step 1: 실패하는 테스트**
  - 치: 다음 자리만 가능, 울은 뒤 같은 패·스지 반대쪽 패 즉시 버리기 금지(쿠이카에, spec §6)
  - 깡 3종: 린샹 쯔모가 패산 끝이 아니라 왕패에서 나온다. 안깡 → 즉시 깡도라, 명깡·가깡 → 다음 타패 후 깡도라(spec §6)
  - 창깡: 가깡한 패로 론 가능 + 창깡 1판. 안깡은 국사무쌍만 창깡 가능
  - **Review Focus 4**: 남은 쯔모 0장 → 깡 선택지 없음. 마지막 패를 퐁한 뒤 타패 → 황패유국
  - **Review Focus 5**: 같은 타패에 1번 퐁 + 2번 론 → 론만 처리. 2·3번 동시 론 → 둘 다 화료, 본장·공탁은 방총자에서 가까운 쪽만. 세 명 론 → `abortive 'tripleRon'`
  - 도중유국: 첫 순 울음 없이 요구패 9종 이상 → `kyuushu` 선택 가능. 첫 순 네 명 같은 풍패 → `suufon`. 두 명 이상이 합 4깡 → 다음 타패가 통과되면 `suukan`. 네 명 리치 성립 → `suucha`
  - 정산 불변식: 모든 결과에서 `Σdeltas` + 공탁 변화량 = 0
- [ ] **Step 2: 실패 확인** → FAIL
- [ ] **Step 3: 구현**
- [ ] **Step 4: 통과 확인** → PASS
- [ ] **Step 5: 커밋** `feat(engine): 울음·깡·선언 우선순위·도중유국·정산`

---

### Task 9: 대국 진행 + 무작위 대국 불변식

**Files:**
- Create: `src/engine/game/match.ts`, `tests/engine/game/randomBot.ts`
- Test: `tests/engine/game/match.test.ts`, `simulation.test.ts`

**Interfaces:**
- Consumes: `createRound`, `RoundResult`, `RuleSet`
- Produces:
  - `interface MatchState { rules: RuleSet; seed: number; roundWind: TileKind; roundNumber: 1|2|3|4; dealer: Seat; startDealer: Seat; honba: number; riichiSticks: number; scores: Record<Seat, number>; round: RoundState; history: RoundResult[]; finished: boolean; awaitingAgariyame: boolean }`
  - `startMatch(rules: RuleSet, seed: number): MatchState` — 처음 친은 시드로 결정
  - `nextRound(match: MatchState): MatchState` — 끝난 국의 결과를 반영해 다음 국 또는 `finished`
  - `chooseAgariyame(match, end: boolean): MatchState`
  - `finalStandings(match): { seat: Seat; rank: 1|2|3|4; points: number; result: number /*(점수−30000)/1000 + 우마, 1위 +오카 20*/ }[]`
- [ ] **Step 1: 실패하는 테스트**
  - 친 화료·친 텐파이 유국 → 연장, 본장 +1. 자식 화료 → 친 이동, 본장 0. 자식 텐파이 유국(친 노텐) → 친 이동, 본장 +1. 도중유국 → 연장, 본장 +1
  - `length 'single'` → 1국 후 종료. `'east'` → 동4국 후. `'south'` → 남4국 후
  - 누가 0점 미만 → 즉시 종료(`tobi`). 0점 딱은 계속
  - 오라스 친이 화료·텐파이해서 1위 → `awaitingAgariyame: true`
  - 최종: 1위 결과에 오카 +20, 우마 +20/+10/−10/−20. 동점은 `startDealer`에 가까운 자리 우선. 남은 공탁은 1위 점수에 더한다
  - **시뮬레이션**: `randomBot`(합법 행동 중 무작위, 시드 고정)으로 반장전 200판. 매 행동 후 (a) 손·울음·버림·패산·왕패 합 136장, id 중복 없음 (b) 점수 합 + 공탁×1000 = 100000. 예외 없이 전부 `finished`
- [ ] **Step 2: 실패 확인** → FAIL
- [ ] **Step 3: 구현**
- [ ] **Step 4: 통과 확인** `npx vitest run tests/engine` → 전부 PASS
- [ ] **Step 5: 커밋** `feat(engine): 대국 진행과 무작위 대국 불변식 시험`

---

### Task 10: PlayerView · 보통 AI · Web Worker

**Files:**
- Create: `src/engine/game/view.ts`, `src/ai/eval.ts`, `src/ai/normal.ts`, `src/ai/worker.ts`, `src/ai/client.ts`
- Test: `tests/engine/game/view.test.ts`, `tests/ai/normal.test.ts`, `tests/ai/simulation.test.ts`

**Interfaces:**
- Consumes: `RoundState`, `legalActions`, `shanten`, `ukeire`, `evaluateWin`
- Produces:
  - `interface PlayerView { seat: Seat; hand: Tile[]; drawn: Tile | null; melds: Record<Seat, Meld[]>; ponds: Record<Seat, PlayerState['pond']>; riichi: Record<Seat, PlayerState['riichi']>; doraIndicators: TileKind[]; wallRemaining: number; scores: Record<Seat, number>; roundWind: TileKind; seatWind: TileKind; honba: number; riichiSticks: number; legal: RoundAction[] }`
  - `toPlayerView(state: RoundState, seat: Seat): PlayerView` — 남의 손패·패산 순서·뒷도라를 담지 않는다
  - `decideNormal(view: PlayerView, rng: () => number): RoundAction`
  - `createAiClient(): { decide(view: PlayerView, level: 'normal'): Promise<RoundAction>; dispose(): void }`
- [ ] **Step 1: 실패하는 테스트**
  - `toPlayerView`를 JSON으로 만든 문자열에 다른 자리 손패의 `id`가 하나도 없다
  - 화료 가능하면 `tsumo`/`ron`을 고른다
  - 타패: 샹텐이 가장 낮아지는 패 중 유효패 장수가 가장 많은 것. 예 손 `"123m456p789s23s11z"` + `7z` 쯔모 → `7z`(kind 33)를 버려 텐파이
  - 멘젠 텐파이·1000점 이상 → 리치
  - 역이 확정되지 않는 울음(역패 퐁이 아닌 퐁으로 역 없는 손이 됨)은 하지 않는다. 역패 퐁은 한다
  - 리치를 건 상대가 있고 자기가 2샹텐 이상 → 그 상대의 현물이 있으면 현물을 버린다
  - 시뮬레이션: `decideNormal` 4명으로 반장전 50판 → 모두 끝나고, Task 9 불변식 유지, 화료율 0보다 크다
- [ ] **Step 2: 실패 확인** → FAIL
- [ ] **Step 3: 구현** — `worker.ts`는 `decideNormal`을 부르는 얇은 진입점. `client.ts`는 `new Worker(new URL('./worker.ts', import.meta.url), { type: 'module' })`. Worker 오류는 Promise reject로 올린다.
- [ ] **Step 4: 통과 확인** → PASS
- [ ] **Step 5: 커밋** `feat(ai): 공개 정보 뷰와 보통 강도 AI`

---

### Task 11: 패 그림(SVG) · 문구

**Files:**
- Create: `src/shared/ui/tile/TileFace.tsx`, `glyphs.tsx`, `TileFace.module.css`
- Modify: `src/shared/i18n/ko.ts` (패 이름·행동 버튼·화면 문구)
- Test: `tests/shared/tileNames.test.ts`

**Interfaces:**
- Produces:
  - `<TileFace kind={TileKind} red?={boolean} size?={'sm'|'md'|'lg'} facedown?={boolean} rotated?={boolean} highlight?={boolean} />`
  - `ko.tile(kind): string` — 예 `'1만(一萬)'`, `'동(東)'`, `'백(白)'`
  - `ko.action[type]: string` — `치(吃)`·`퐁(碰)`·`깡(槓)`·`리치(立直)`·`쯔모(自摸)`·`론(栄和)`·`넘기기`
- [ ] **Step 1: 실패하는 테스트** — 34종 `ko.tile` 전부 비어 있지 않고 서로 다르다.
- [ ] **Step 2: 실패 확인** → FAIL
- [ ] **Step 3: 구현** — 만수는 한자 숫자 + 萬, 통수는 원, 삭수는 대나무 막대, 1삭은 새 대신 단순한 장식 문양, 자패는 한자. 빨간 5는 무늬만 빨강. 색은 토큰. 특정 게임의 패 그림을 따라 그리지 않는다.
- [ ] **Step 4: 통과 확인 + 화면 확인** — `App.tsx`에 임시로 34종을 그려 `npm run dev`로 눈으로 확인한 뒤 그 임시 코드는 지운다.
- [ ] **Step 5: 커밋** `feat(ui): SVG 패 그림과 한국어 문구`

---

### Task 12: 대국 화면

**Files:**
- Create: `src/features/table/ui/TableScreen.tsx`, `HandView.tsx`, `Pond.tsx`, `MeldRow.tsx`, `CenterPanel.tsx`, `ActionBar.tsx`, `*.module.css`, `src/features/table/model/useMatch.ts`, `useAiTurns.ts`, `nextDeciders.ts`, `src/features/table/index.ts`
- Test: `tests/features/table/useMatchLogic.test.ts`

**Interfaces:**
- Consumes: `startMatch`, `applyAction`, `nextRound`, `toPlayerView`, `createAiClient`, `TileFace`, `ko`
- Produces:
  - `useMatch(options: MatchOptions): { match: MatchState; view: PlayerView; act(a: RoundAction): void; proceed(): void; aiStatus: 'idle'|'thinking'|'error'; retryAi(): void }`
  - `export { TableScreen }` from `index.ts`
- [ ] **Step 1: 실패하는 테스트** — `useMatch`의 순수 부분(누가 다음에 결정해야 하는가)을 `nextDeciders(state: RoundState): Seat[]`로 빼서 시험: `awaitDiscard` → `[turn]`, `awaitCall` → 선언 가능한 자리 전부.
- [ ] **Step 2: 실패 확인** → FAIL
- [ ] **Step 3: 구현**
  - 배치: 아래 나, 오른쪽 하가, 위 대면, 왼쪽 상가. 버림패 6장 줄, 리치 선언패는 옆으로 눕힘. 중앙에 국·본장·공탁·남은 패 수·도라 표시패·네 자리 점수와 바람
  - 내 손패: 정렬, 쯔모 패는 간격을 띄움. 클릭하면 버림. 리치는 버튼을 누른 뒤 버릴 패 선택(텐파이 유지 패만 활성)
  - 행동 버튼은 `legalActions`에 있는 것만. 선언 대기 중 넘기기 버튼
  - AI 차례: 300–700ms 지연 후 `createAiClient().decide`. `aiStatus 'error'`이면 오류 문구 + 다시 시도 버튼(spec 3상태)
  - 모든 패 이름·용어에 `title` 속성으로 `ko` 문구(설명서 연결은 3차)
- [ ] **Step 4: 통과 확인 + 화면 확인** — `npm test` PASS. `npm run dev`로 1국을 끝까지 직접 두어 본다(타패·리치·퐁·화료 또는 유국까지).
- [ ] **Step 5: 커밋** `feat(table): 대국 화면과 AI 차례 진행`

---

### Task 13: 결과 화면 · 대국 종료 · 홈

**Files:**
- Create: `src/features/result/ui/WinDialog.tsx`, `DrawDialog.tsx`, `MatchEndScreen.tsx`, `*.module.css`, `src/features/result/index.ts`, `src/features/home/ui/HomeScreen.tsx`, `src/features/home/model/matchOptions.ts`, `src/features/home/index.ts`, `src/app/router.ts`
- Modify: `src/app/App.tsx`
- Test: `tests/features/home/matchOptions.test.ts`

**Interfaces:**
- Produces:
  - `interface MatchOptions { length: RuleSet['length']; redFives: 0|3; kuitan: boolean; seed: number }`
  - `toRuleSet(o: MatchOptions): RuleSet` — `STANDARD_RULES`에 세 값만 덮어쓴다
  - `type Route = { name: 'home' } | { name: 'table'; options: MatchOptions } | { name: 'matchEnd'; standings: ReturnType<typeof finalStandings> }`, `useRouter(): { route: Route; go(r: Route): void }`
- [ ] **Step 1: 실패하는 테스트** — `toRuleSet({length:'east', redFives:0, kuitan:false, seed:1})` → 세 값만 다르고 나머지는 `STANDARD_RULES`와 같다.
- [ ] **Step 2: 실패 확인** → FAIL
- [ ] **Step 3: 구현**
  - 홈: 대국 길이(1국/동풍전/반장전), 빨간 5 있음/없음, 쿠이탕 있음/없음, 시작 버튼. 시드는 시작 시점 난수(엔진 밖이라 허용)
  - 화료 창: 화료 손패·화료패, 역 목록(이름·판), 도라·뒷도라·빨간 5, 부 항목별 내역과 올림, 판·부 → 점수 한 줄, 네 자리 점수 변화
  - 유국 창: 종류(황패·도중유국 사유), 텐파이 자리 손패 공개, 점수 변화
  - 오라스 종료 선택: 사람이 친이면 "여기서 끝내기 / 계속" 버튼
  - 대국 종료: 순위·점수·우마·오카 포함 최종 결과, 홈으로
- [ ] **Step 4: 통과 확인 + 화면 확인** — 동풍전을 한 판 끝까지 두어 화료 창·유국 창·종료 화면을 모두 본다.
- [ ] **Step 5: 커밋** `feat(result): 화료·유국 풀이, 대국 종료, 홈 화면`

---

### Task 14: 1차 마무리 — 설치형 웹앱 · 개인 GitHub · exe 포장 승인

**Files:**
- Create: `public/manifest.webmanifest`, `public/sw.js`, `public/icons/*`
- Modify: `index.html`, `src/app/main.tsx`, `vite.config.ts`(`base`를 저장소 이름으로)

- [ ] **Step 1: 매니페스트·서비스 워커** — 라이브러리 없이. 서비스 워커는 빌드 산출물을 버전 이름 캐시에 담고, 새 버전이 오면 옛 캐시를 지운다. 등록은 `import.meta.env.PROD`일 때만.
- [ ] **Step 2: 확인** — `npm run build && npx vite preview`, 브라우저 개발자 도구에서 오프라인으로 바꾸고 새로고침해도 열린다.
- [ ] **Step 3: 사용자에게 개인 GitHub 아이디를 묻는다.** 저장소 이름·공개 여부(Pages 무료는 공개만)를 확인받는다. `gh auth status`가 회사 계정이면 개인 계정으로 바꾸는 방법을 안내하고 멈춘다.
- [ ] **Step 4: 올리기** — 확인을 받은 뒤 push, GitHub Actions로 Pages 배포. 배포 주소를 PC 브라우저로 열어 1국을 끝까지 둔다. 아이패드 Safari 확인은 사용자에게 주소와 "홈 화면에 추가" 방법을 알려 드리고 결과를 받는다.
- [ ] **Step 5: exe 포장 승인 게이트** — Electron과 Tauri를 이유·대안·영향(설치 파일 크기, 필요한 도구) 3줄로 비교해 권장안과 함께 제시한다. 승인 전에는 설치하지 않는다. 승인되면 별도 계획으로.
- [ ] **Step 6: 커밋** `feat: 설치형 웹앱과 Pages 배포`

---

## 2~4차 개요 (각 차수 시작 때 별도 계획)

- **2차 — 코치·복기·통계·소리**: 코치 4종(추천 버림패+이유, 샹텐·유효패, 역 도달 가능성·역 없는 울음 경고, 위험패), 대국 기록(시드+행동) 저장·불러오기·내보내기, 복기(되감기·AI 추천 비교·화료 풀이), 개인 통계, Web Audio 합성 소리(아이패드 첫 터치에서 켬).
- **3차 — 튜토리얼·문제집·설명서·6단계 화면**: `content/` 대본·문제·설명서와 엔진 검산 시험(spec §8), 직접 점수 계산해 보기, 6단계 선택 화면과 단계별 기본값, 용어 → 설명서 연결.
- **4차 — 고급 AI·대인전**: 약함·강함·최강(시뮬레이션) AI, 성격 4종, 사람다운 실수, 6단계 테이블 준비 체험·선언 제한 시간·점봉 직접 내기.
