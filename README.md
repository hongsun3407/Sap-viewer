# SAP Viewer — 영업 운영 대시보드

수주·매출·납기 현황을 한 화면에서 보는 대시보드 웹 페이지입니다.
React + TypeScript + Vite로 만든 정적 사이트라 Vercel·Netlify에 그대로 올라갑니다.

![대시보드](docs/preview.png)

## 무엇이 들어 있나

- **히어로 지표** — 선택한 기간의 총 매출, 직전 동기간 대비 증감, 목표 달성률 미터
- **스탯 타일** — 수주 건수·평균 수주 금액 + 12포인트 스파크라인
- **월별 매출과 목표** — 하나의 축을 쓰는 2계열 선 그래프(크로스헤어 툴팁, 키보드 ←/→ 탐색)
- **지역별 매출** — 가로 막대. 지역 필터가 걸리면 자동으로 *제품군별* 로 축을 바꿉니다
- **월별 제품군 구성** — 누적 세로 막대. 구간 사이는 테두리가 아니라 2px 표면 간격으로 나눕니다
- **최근 수주 현황** — 상태 배지(아이콘 + 라벨)가 붙은 표

접근성·가독성 규칙을 지켜서 만들었습니다.

- 모든 차트에 **표 보기** 쌍둥이가 있어 값이 색이나 호버에 갇히지 않습니다
- 색은 색각 이상 시뮬레이션 검증을 통과한 팔레트를 라이트/다크 각각 별도 스텝으로 사용합니다
- 상태는 색 단독이 아니라 **아이콘 + 라벨**로 표시합니다
- 필터는 차트 밖 한 줄에 모여 아래 모든 카드를 같은 기준으로 스코프합니다
- OS 설정에 따라 다크 모드로 뜨고, 헤더의 토글이 그 위에서 이깁니다

## 로컬에서 실행

```bash
npm install
npm run dev      # http://localhost:5173
npm run build    # dist/ 에 정적 파일 생성
npm run preview  # 빌드 결과 미리보기
```

Node 20 이상을 권장합니다.

## 배포

### Vercel

1. https://vercel.com 에서 **Add New → Project**
2. 이 저장소(`hongsun3407/Sap-viewer`)를 Import
3. 설정은 건드릴 필요 없습니다 — 저장소의 `vercel.json`에 프레임워크(Vite),
   빌드 명령(`npm run build`), 출력 디렉터리(`dist`)가 이미 들어 있습니다
4. **Deploy**

이후 이 브랜치에 push할 때마다 프리뷰 배포가, 기본 브랜치에 머지되면 프로덕션 배포가 자동으로 돕니다.

### Netlify

1. https://app.netlify.com 에서 **Add new site → Import an existing project**
2. GitHub에서 이 저장소를 선택
3. 빌드 설정은 `netlify.toml`이 채웁니다 (`npm run build` → `dist`, Node 20)
4. **Deploy site**

### 정리

두 설정 파일 모두 SPA 리라이트(`/* → /index.html`)와
해시가 붙은 `assets/` 파일에 1년 캐시 헤더를 걸어 둡니다.
한쪽만 쓸 거라면 나머지 설정 파일은 지워도 됩니다.

## 데이터 교체

지금 보이는 숫자는 `src/data/dataset.ts`가 시드 기반으로 생성하는 데모 값입니다.
실제 데이터를 붙일 때는 이 모듈만 API 호출로 바꾸면 됩니다 —
`FACTS`(월 × 지역 × 제품군의 매출·목표·건수)와 `ORDERS`(수주 행)의
형태만 맞춰 주면 집계·차트·표는 그대로 동작합니다.

## 구조

```
src/
  App.tsx              화면 조립 + 필터 상태
  data/dataset.ts      데모 데이터 (여기만 교체하면 실데이터 연결)
  lib/aggregate.ts     필터 적용과 집계
  lib/format.ts        금액·월·축 눈금 포맷
  lib/useMeasure.ts    컨테이너 실측 폭 (차트 글자 크기를 카드 폭과 무관하게)
  components/          차트·카드·표·필터 컴포넌트
```

차트는 라이브러리 없이 SVG로 직접 그립니다. 번들이 가볍고,
막대 두께·간격·툴팁 동작을 규칙대로 맞추기 쉽습니다.

## 덤: 파이썬 UI 계산기

같은 저장소에 tkinter 로 만든 데스크톱 계산기가 들어 있습니다. 웹 대시보드와는 별개로 동작합니다.

```bash
python3 main.py
```

조작법과 구조는 [`calculator/README.md`](calculator/README.md) 를 보세요.
