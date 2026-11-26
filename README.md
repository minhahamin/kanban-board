# Kanban Board

복잡한 클라이언트 상태(드래그 중 임시 상태, undo/redo, 영속화)를 백엔드 없이 다루는 칸반 보드입니다. Zustand + dnd-kit + TypeScript로 만들었습니다.

![Vite](https://img.shields.io/badge/Vite-8-646CFF?logo=vite&logoColor=white)
![React](https://img.shields.io/badge/React-19-61DAFB?logo=react&logoColor=black)
![TypeScript](https://img.shields.io/badge/TypeScript-strict-3178C6?logo=typescript&logoColor=white)
![Tailwind](https://img.shields.io/badge/Tailwind_CSS-v4-06B6D4?logo=tailwindcss&logoColor=white)
![Tests](https://img.shields.io/badge/tests-Vitest-6E9F18?logo=vitest&logoColor=white)

**Live Demo:** <https://minhahamin.github.io/kanban-board/>

## 스크린샷

| 라이트 | 다크 | 모바일 |
| --- | --- | --- |
| ![light](docs/screenshot-light.png) | ![dark](docs/screenshot-dark.png) | ![mobile](docs/screenshot-mobile.png) |

카드 상세 편집: ![dialog](docs/screenshot-dialog.png)

> GIF 데모는 아직 없습니다. 필요하면 `docs/demo.gif`를 추가하고 이 줄을 교체하세요.

## 한눈에 보기

| 항목 | 내용 |
| --- | --- |
| 프로젝트 목적 | 서버 없이 복잡한 클라이언트 상태관리(undo/redo, 드래그 트랜잭션, 영속화)와 접근성을 구현해 보는 것 |
| 개발 기간 | 1인 개발 (기간은 직접 기입: `____`) |
| 담당 | 기획, 디자인, 개발 전부 |
| 핵심 역량 | 상태관리(정규화 + 순수 리듀서 + 히스토리), 접근성(키보드 이동, 라이브 리전, 네이티브 dialog), 성능(셀렉터 분리, memo, 구조적 공유) |

## 주요 기능

- 보드 / 컬럼 / 카드 생성, 수정, 삭제 (이름은 클릭해서 바로 수정, 카드는 상세 다이얼로그에서 편집)
- 카드 드래그 앤 드롭: 컬럼 안 정렬, 컬럼 간 이동 (마우스, 터치 long-press, 키보드)
- 키보드만으로 이동: `Space`로 집고 방향키로 이동 후 `Space`로 놓기, 또는 `Alt + 방향키`로 즉시 한 칸 이동. 이동 결과는 스크린리더용 라이브 리전으로 안내
- Undo / Redo (`Ctrl+Z`, `Ctrl+Shift+Z`, 상단 버튼). 삭제 직후에는 토스트의 "실행 취소"로 복구
- localStorage 자동 저장, 스키마 버전(`version`) 포함, 손상/미래 버전 데이터는 안전하게 시드로 폴백
- 라벨(6종), 마감일(기한 지남/오늘/내일 강조), 제목+설명 검색, 라벨/마감일 필터
- 다크모드(시스템 설정 따라가고 수동 전환 가능), 모바일 대응(컬럼 스냅 스크롤, 터치 long-press 드래그)

## 기술 스택과 선택 이유

| 기술 | 선택 이유 |
| --- | --- |
| Vite + React 19 + TypeScript(strict) | 빠른 개발 루프. `noUncheckedIndexedAccess`까지 켜서 정규화 상태의 인덱싱 실수를 컴파일 단계에서 잡음 |
| **Zustand** (Redux Toolkit 대신) | 아래 "상태관리 선택 이유" 참고 |
| @dnd-kit (core, sortable) | 키보드 센서, 스크린리더 안내, 터치 센서를 기본 제공해 접근성 요구와 맞음. HTML5 DnD API는 터치/키보드 지원이 약함 |
| Tailwind CSS v4 | 디자인 토큰을 CSS 변수로 두고 `@theme inline`으로 연결해 다크모드 전환을 변수 교체만으로 처리 |
| Vitest + Testing Library | Vite 설정을 그대로 재사용, 스토어(순수 로직)와 UI 통합 테스트를 같은 러너로 실행 |
| GitHub Actions + Pages | main push 시 테스트, 빌드, 배포 자동화 |

### 상태관리 선택 이유: Zustand

- 이 앱의 핵심 로직은 "순수 리듀서 `reduce(data, action)`"와 "히스토리 스택"입니다. 리듀서는 라이브러리와 무관한 순수 함수로 직접 작성했기 때문에, 스토어 라이브러리에 요구되는 것은 구독/셀렉터 기능뿐이었습니다.
- Zustand는 `useKanban(selector)` 형태로 컴포넌트가 필요한 조각만 구독하게 해 주고, 보일러플레이트(Provider, slice, thunk)가 거의 없습니다. 리렌더 최적화가 이 프로젝트의 평가 포인트라 셀렉터 중심 모델이 잘 맞았습니다.
- Redux Toolkit도 후보였습니다. 미들웨어/DevTools 생태계는 강점이지만, 이 규모에서는 이득보다 설정 비용이 크다고 판단했습니다. 그 대신 시간 여행 디버깅(DevTools)은 포기했고, 액션 로그는 테스트로 검증하는 방식을 택했습니다.

## 기술적 도전과 해결

### 1. 드래그 중 수십 번 바뀌는 상태를 undo 한 번으로 묶기

- **문제**: 컬럼 경계를 넘는 드래그는 `dragOver`마다 카드 위치를 바꿔야 시각적으로 자연스럽지만, 그대로 history에 쌓으면 한 번 옮기고 Ctrl+Z를 여러 번 눌러야 했습니다. 또 Esc로 취소하면 원래 위치로 돌아가야 합니다.
- **원인**: "UI에 보이는 상태"와 "사용자 의도 단위(하나의 이동)"가 다릅니다.
- **해결**: 스토어에 드래그 트랜잭션을 두었습니다. `beginDrag()`가 시작 시점 스냅샷(`dragBase`)을 저장하고, `moveLive()`는 history 없이 현재 상태만 갱신하며, `endDrag(commit)`에서 커밋이면 `dragBase`를 past에 한 번만 push, 취소면 `dragBase`로 복원합니다. 시작과 끝 배치가 같으면(제자리 드롭) 기록하지 않습니다. 드래그 중 undo는 무시하고 localStorage 저장도 보류합니다.
- **결과**: 어떤 경로로 이동해도 undo 1회로 원위치. `useKanban.test.ts`에서 "여러 번 live 이동 후 history 1건", "취소 시 복원", "제자리 드롭은 기록 없음"을 테스트로 고정했습니다.

### 2. undo 스냅샷을 저렴하게: 정규화 + 구조적 공유

- **문제**: undo/redo를 위해 상태 전체를 저장하면 메모리/복사 비용이 커질 수 있고, 매번 새 객체가 만들어지면 모든 구독 컴포넌트가 리렌더됩니다.
- **원인**: 중첩 배열(보드 -> 컬럼 -> 카드) 구조에서는 카드 하나를 바꿔도 상위 객체가 전부 복제되기 쉽습니다.
- **해결**: 상태를 `boards / columns / cards` 맵으로 정규화하고(컬럼은 `cardIds`만 보유), 리듀서는 바뀐 경로만 새 객체로 만들고 나머지는 참조를 유지합니다. 변화가 없는 액션은 입력과 같은 참조를 반환해 history 기록 자체를 건너뜁니다. 그래서 히스토리 스냅샷은 "서로 대부분의 참조를 공유하는 객체"가 되며, 별도의 diff/patch 로직 없이 상한(100개)만 둬서 관리합니다.
- **결과**: "수정하지 않은 카드/컬럼의 참조가 유지된다", "원본 상태를 변경하지 않는다"를 `reducer.test.ts`로 검증. 다만 patch(예: Immer patches) 방식보다 메모리를 덜 쓴다고 측정해서 확인한 것은 아니며, 이 규모에서 충분하다고 판단한 선택입니다.

### 3. 필터/수정 시 불필요한 리렌더 줄이기

- **문제**: 검색어를 타이핑할 때마다 보드 전체(모든 컬럼, 카드)가 리렌더되면 카드가 많아질수록 입력이 끊길 수 있습니다.
- **원인**: 필터 상태를 상위에서 받아 카드 목록을 계산해 내려주면 구독 범위가 넓어집니다.
- **해결**: 각 `SortableCard`가 `cards[id]`와 "이 카드가 필터를 통과하는가(boolean)"만 셀렉터로 구독하도록 분리했고, 컬럼은 `columns[id]`와 표시 개수(number)만 구독합니다. 모든 컴포넌트는 `memo`이고 핸들러는 `useCallback`이거나 `getState()` 기반이라 props가 안정적입니다.
- **결과**: 근거를 테스트로 남겼습니다(`App.test.tsx`, `renderProbe`로 렌더 횟수 측정). 카드 하나를 수정하면 그 카드만 1회 리렌더, 결과가 달라지지 않는 검색어 입력은 0회 리렌더, 카드를 다른 컬럼으로 옮기면 출발/도착 컬럼 2개만 리렌더됩니다. 이는 테스트 시나리오(시드 데이터 7장)에서의 측정이며 대규모 데이터 벤치마크는 하지 않았습니다.

### 4. 키보드 접근성: 이동 후 사라지는 포커스

- **문제**: 카드를 다른 컬럼으로 옮기면 React가 DOM을 다른 부모 아래에 새로 마운트해 포커스가 사라집니다. dnd-kit의 키보드 드래그만으로는 키 입력 순서가 길어 빠른 조작에 불편했습니다.
- **해결**: dnd-kit KeyboardSensor는 `Space`만 시작 키로 쓰고(`Enter`는 카드 상세 열기에 할당), 추가로 `Alt + 방향키`로 즉시 한 칸 이동하는 경로를 만들었습니다. 이동 목적지 계산은 순수 함수 `moveCardByDirection`으로 분리해 테스트했고, 이동 후 `requestAnimationFrame`에서 `data-card-id`로 포커스를 복원하며 결과를 `aria-live` 영역에 한국어로 안내합니다. 상세 편집은 네이티브 `<dialog>.showModal()`을 써서 포커스 트랩/Esc/배경 inert를 직접 구현하지 않고 얻었습니다.
- **결과**: 마우스 없이 카드 이동, 편집, 삭제, undo가 가능합니다. 실제 스크린리더(NVDA, VoiceOver)로 검증하지는 못했고, 키보드 동작은 Playwright로 확인했습니다.

## 알려진 제한

- 검색/필터가 켜져 있는 동안에는 카드 이동(드래그, 키보드)이 잠깁니다. 보이지 않는 카드와의 순서가 모호해지는 문제를 피하기 위한 의도적 선택입니다.
- 컬럼 순서 변경(드래그)은 구현하지 않았습니다.
- 라벨은 고정 6종이며 이름/색 편집은 없습니다.
- 다중 탭 동기화는 없습니다(마지막에 저장한 탭의 상태가 남음).
- undo 히스토리는 새로고침하면 사라집니다(문서 데이터만 저장).

## 폴더 구조

```
src/
  store/
    types.ts        # 도메인 타입, Action 유니온
    reducer.ts      # 순수 리듀서 (구조적 공유)
    moveCard.ts     # 카드 이동 / 키보드 목적지 계산 / 배치 비교
    useKanban.ts    # Zustand 스토어: history, 드래그 트랜잭션, UI 상태, 저장 구독
    persist.ts      # localStorage 저장/복원, 스키마 버전, 마이그레이션 훅
    filter.ts       # 검색/라벨/마감일 필터 판정
    seed.ts         # 첫 방문용 예시 데이터
    actions.ts      # 키보드 이동(포커스 복원, 안내)
  components/       # Header, BoardView(DndContext), ColumnView, SortableCard, CardDialog ...
  lib/              # 날짜, 라벨, id, 렌더 프로브
  test/setup.ts     # 테스트 환경 설정
.github/workflows/deploy.yml
```

## 실행 방법

```bash
npm install
npm run dev        # http://localhost:5173/kanban-board/
```

## 테스트 / 빌드 / 배포

```bash
npm test           # Vitest (리듀서, 이동 로직, undo/redo, 영속화, 필터, UI 통합, 리렌더 횟수)
npm run build      # tsc 타입 검사 + vite build
npm run preview
```

- 배포: `main`에 push하면 `.github/workflows/deploy.yml`이 `npm ci`, `npm test`, `npm run build` 후 GitHub Pages로 배포합니다.
- 최초 1회: 레포 Settings > Pages > Source를 **GitHub Actions**로 설정하세요.
- 레포 이름을 바꾸면 `vite.config.ts`의 `base`(현재 `/kanban-board/`)와 `index.html`의 favicon 경로도 함께 바꿔야 합니다.

## 회고

**배운 점**
- 상태를 "문서(undo 대상)"와 "UI(비대상)"로 나누는 것만으로 undo/redo 설계가 단순해졌습니다.
- 드래그처럼 연속적인 입력은 "미리보기 상태"와 "확정 상태"를 분리하는 트랜잭션 모델이 필요하다는 점을 직접 겪었습니다.
- 접근성은 나중에 덧붙이기보다 이동 로직을 순수 함수로 분리해 두면 키보드/마우스 경로가 같은 코어를 공유해 테스트하기 쉬웠습니다.

**개선 계획**
- 컬럼 드래그 정렬, 라벨 편집, 카드 수가 많을 때의 가상화
- 필터 중에도 이동이 가능하도록 "보이는 카드 기준 index -> 전체 index" 변환 구현
- Playwright E2E 테스트와 실제 스크린리더 검증, 데모 GIF 추가
- 다중 탭 동기화(`storage` 이벤트)
