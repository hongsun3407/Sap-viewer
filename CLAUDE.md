# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## 프로젝트

SAP Viewer — 수주·매출·납기 현황 대시보드. React 18 + TypeScript + Vite로 만든
단일 페이지 정적 사이트. 백엔드·라우터·상태 관리 라이브러리 없음.
UI 텍스트와 코드 주석은 한국어로 작성한다.

## 명령어

```bash
npm install
npm run dev        # http://localhost:5173
npm run build      # tsc -b && vite build → dist/
npm run preview    # 빌드 결과 확인
npm run typecheck  # 타입 검사만
```

Node 20 이상. **테스트 러너와 린터는 설정되어 있지 않다** — 검증 수단은
`npm run build`(타입 검사 포함)와 브라우저 확인뿐이다. 변경 후에는 최소한
`npm run build`를 돌려서 타입이 깨지지 않았는지 확인한다.

`tsconfig.json`은 `strict`, `noUnusedLocals`, `noUnusedParameters`가 켜져 있어서
쓰지 않는 변수·인자만으로도 빌드가 실패한다.

## 개발 환경은 Windows다

주 개발 환경이 Windows이므로 **플랫폼 의존 요소를 새로 들이지 않는다.**
현재 코드베이스는 쉘 스크립트·유닉스 경로·`child_process` 호출이 전혀 없고
npm 스크립트도 `vite`/`tsc`만 부른다. 이 상태를 유지한다.

- npm 스크립트에 `rm -rf`, `cp`, `&&` 뒤의 유닉스 명령, `$VAR` 치환을 쓰지 않는다.
  파일 정리가 필요하면 `rimraf` 같은 크로스플랫폼 패키지를 의존성으로 넣는다.
  (`&&`로 npm 스크립트를 잇는 것 자체는 cmd.exe에서도 동작하므로 문제없다.)
- 경로는 `/`로 쓴다 — Vite·TS·Node 모두 Windows에서 `/`를 받는다.
  역슬래시는 문자열 이스케이프와 충돌한다.
- 파일명 대소문자만 다른 파일을 만들지 않는다. Windows 파일 시스템은
  대소문자를 구분하지 않아 import가 조용히 엇갈린다.
- 줄바꿈은 `.gitattributes`가 강제한다(저장소 안은 LF, `.bat`/`.cmd`만 CRLF).
  줄바꿈만 바뀐 diff가 보이면 `.gitattributes`를 우회한 것이므로 커밋하지 않는다.
- `engines.node`가 `>=20`이다. Node 18에서는 Vite 5가 조용히 이상하게 동작한다.

## 데이터 흐름

한 방향으로 흐르는 얇은 파이프라인이다. 새 지표나 차트를 추가할 때 이 순서를 따른다.

```
data/dataset.ts   FACTS(월×지역×제품군의 revenue/target/orders) + ORDERS(수주 행)
      ↓
lib/aggregate.ts  sliceData(filters) → Slice { facts, months, prevFacts }
                  byMonth / byRegion / byCategory / byCategoryStack / sum / delta
      ↓
App.tsx           필터 상태 보유 + 집계 결과를 카드에 배분
      ↓
components/       차트·표·카드 (프레젠테이션 전용, 데이터 접근 없음)
```

- `dataset.ts`는 mulberry32 시드 PRNG로 **결정적으로** 데모 값을 생성한다.
  새로고침해도 숫자가 흔들리지 않는다. 실데이터 연결은 이 모듈만
  API 호출로 교체하면 되고, `FACTS`/`ORDERS`의 형태만 지키면 하위는 그대로 동작한다.
- `sliceData`는 현재 구간과 **직전 동일 길이 구간(`prevFacts`)을 함께** 돌려준다.
  증감(`delta`) 표시가 여기에 의존한다.
- 집계 함수는 모두 순수 함수다. `App.tsx`에서 `useMemo`로 감싸 호출한다.
- 필터는 `useDeferredValue`로 지연 적용한다. `filters`(즉시)와 `applied`(지연)가
  다른 동안이 `stale`이고, 이때 `.viz-body[data-stale='true']`가 이전 렌더를
  흐리게 유지한다 — 스켈레톤을 넣지 않고 레이아웃을 고정하기 위함.
  **차트에 넘기는 값은 항상 `applied` 기준이어야 한다.**

## 차트 구현 규칙

차트 라이브러리를 쓰지 않고 SVG를 직접 그린다. 새 차트도 같은 방식으로 만든다.

- **폭은 `useMeasure`로 실측한다.** viewBox 스케일링에 맡기면 카드 폭에 따라
  축·라벨 글자 크기가 제각각이 된다. `<svg>`의 `width`/`height`는 실측 픽셀 그대로.
- **축 눈금은 `lib/format.ts`에서 만든다.** 막대는 항상 0에서 자라므로
  `niceTicks(max)`, 선 그래프는 추세가 보이도록 `niceDomain(min, max)`
  (값이 0에서 멀면 축을 데이터 주변으로 좁힌다).
- **x축 라벨은 폭에 맞춰 `step` 간격으로 솎아낸다** (겹침 방지). 마지막 라벨은 항상 표시.
- **호버/포커스 히트 영역은 별도의 투명 `<rect data-hit>`** 로 만들고
  `tabIndex`/`role="button"`/`aria-label`을 붙인다. 마크 자체에 핸들러를 달지 않는다.
- 툴팁은 `Tooltip`의 `TooltipState`(x, y, title, rows) 하나로 통일한다.
  이름은 항상 `textContent`로만 넣는다(문자열 결합 금지).
- 값 라벨은 좁은 폭에서 접는다 (`LineChart`의 `showEndLabel`, `StackedBarChart`의
  `showTotalLabel`). 값은 툴팁과 표 보기가 대신 나른다.
- 누적 막대의 구간 구분은 테두리가 아니라 2px 표면 간격(`GAP`)으로 만든다.
  둥근 모서리는 데이터 끝 쪽만, 기준선 쪽은 각지게.
- 금액 포맷은 `format.ts`만 쓴다: `compactWon`(억/조 압축, 타일·툴팁),
  `compactAxis`(축, 접미사 없음), `formatWon`(전체 자릿수, 표),
  `shortMonth`(축 `26.08`) / `longMonth`(툴팁·표 `2026년 8월`).

## 접근성·표현 규칙

이 저장소가 지키는 규칙이다. 새 UI도 여기에 맞춘다.

- **모든 차트는 `ChartCard`로 감싸고 `table` prop에 표 보기 쌍둥이를 넘긴다.**
  값이 색이나 호버에만 갇히면 안 된다. 차트만 있는 카드를 만들지 않는다.
- **상태·증감은 색 단독으로 표현하지 않는다.** `StatusBadge`는 아이콘 + 라벨,
  `Delta`는 화살표 + 부호를 함께 붙인다.
- 시리즈가 둘 이상이면 `Legend`를 항상 붙인다.
- 막대가 하나뿐이면 차트가 아니라 숫자로 표시한다(`App.tsx`의 breakdown 분기 참고).
- 필터는 차트 밖 `FilterBar` 한 줄에 모아 아래 모든 카드를 같은 기준으로 스코프한다.
- 표는 `DataTable`을 쓴다 — `caption`이 `.sr-only`로 들어가고 숫자 열은
  `align: 'right'`(→ `.num`)로 정렬한다.

## 색과 테마

- 색은 **CSS 변수만** 쓴다. TSX에서 하드코딩한 hex는 `StatusBadge`의 배지 아이콘
  (SVG fill)이 예외다. 시리즈 색은 `App.tsx`의 `SERIES` 배열
  (`var(--series-1..4)`)에서 온다.
- `styles.css`의 토큰은 **세 곳에 선언한다**: `:root`(라이트 기본),
  `@media (prefers-color-scheme: dark) :root:where(:not([data-theme='light']))`,
  그리고 `:root[data-theme='dark']`. 헤더 토글이 OS 설정을 양방향으로 이겨야 하므로
  새 토큰을 넣을 때 세 블록 모두에 넣는다. 다크는 라이트와 다른 스텝을 쓴다(같은 값 복사 금지).
- 테마 상태는 `App.tsx`의 `useTheme`이 `document.documentElement.dataset.theme`에 쓴다.

## 레이아웃

`.grid`는 12열 그리드이고 카드는 `span-3/4/6/8/12` 클래스로 폭을 잡는다.
900px 이하에서 `span-4/6/8`은 12열로, `span-3`은 6열로 접힌다.
새 카드도 이 클래스 집합을 쓴다(임의의 span 값을 만들지 않는다).

## 배포

`vercel.json`과 `netlify.toml` 둘 다 들어 있고, 각각 SPA 리라이트
(`/* → /index.html`)와 `assets/*` 1년 캐시 헤더를 건다. 빌드 설정을 바꾸면
**두 파일을 함께** 고쳐야 한다.
