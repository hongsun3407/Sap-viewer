/** 큰 금액을 억/조 단위로 압축. 스탯 타일·축 라벨용. */
export function compactWon(value: number): string {
  const abs = Math.abs(value);
  if (abs >= 1_0000_0000_0000) return `${trim(value / 1_0000_0000_0000)}조원`;
  if (abs >= 1_0000_0000) return `${trim(value / 1_0000_0000)}억원`;
  if (abs >= 1_0000) return `${trim(value / 1_0000)}만원`;
  return `${Math.round(value).toLocaleString('ko-KR')}원`;
}

/** 축 눈금용 — 단위 접미사 없이 짧게. */
export function compactAxis(value: number): string {
  const abs = Math.abs(value);
  if (abs >= 1_0000_0000) return `${trim(value / 1_0000_0000)}억`;
  if (abs >= 1_0000) return `${trim(value / 1_0000)}만`;
  return Math.round(value).toLocaleString('ko-KR');
}

function trim(n: number): string {
  const rounded = Math.abs(n) >= 100 ? Math.round(n) : Math.round(n * 10) / 10;
  return rounded.toLocaleString('ko-KR');
}

export function formatWon(value: number): string {
  return `${Math.round(value).toLocaleString('ko-KR')}원`;
}

export function formatCount(value: number): string {
  return value.toLocaleString('ko-KR');
}

export function formatPercent(value: number, digits = 1): string {
  return `${value >= 0 ? '' : '−'}${Math.abs(value).toFixed(digits)}%`;
}

/** 2026-08 → 26.08 (축), 2026년 8월 (툴팁·표) */
export function shortMonth(key: string): string {
  const [y, m] = key.split('-');
  return `${y.slice(2)}.${m}`;
}

export function longMonth(key: string): string {
  const [y, m] = key.split('-');
  return `${y}년 ${Number(m)}월`;
}

/** 0/1,000/2,000 처럼 읽기 좋은 눈금 값을 만든다. */
export function niceTicks(max: number, count = 4): number[] {
  if (max <= 0) return [0];
  const raw = max / count;
  const mag = Math.pow(10, Math.floor(Math.log10(raw)));
  const norm = raw / mag;
  const step = (norm <= 1 ? 1 : norm <= 2 ? 2 : norm <= 2.5 ? 2.5 : norm <= 5 ? 5 : 10) * mag;
  // 데이터 최대값 위쪽 눈금까지 — 마지막 눈금이 max보다 작으면 마크가 축 밖으로 넘친다
  const topTick = Math.ceil(max / step) * step;
  const ticks: number[] = [];
  for (let v = 0; v <= topTick + step * 0.001; v += step) ticks.push(v);
  return ticks;
}

/**
 * 선 그래프용 축 구간. 값이 0에서 멀리 떨어져 있으면 0까지 끌고 내려오지 않고
 * 데이터 주변으로 축을 좁혀 추세가 보이게 한다(막대는 항상 0에서 자란다).
 */
export function niceDomain(min: number, max: number, count = 4): { ticks: number[]; lo: number; hi: number } {
  if (!(max > 0)) return { ticks: [0], lo: 0, hi: 1 };
  if (min <= 0 || min < max * 0.35) {
    const ticks = niceTicks(max, count);
    return { ticks, lo: 0, hi: ticks[ticks.length - 1] };
  }

  const span = max - min || max * 0.1;
  const raw = span / (count - 1);
  const mag = Math.pow(10, Math.floor(Math.log10(raw)));
  const norm = raw / mag;
  const step = (norm <= 1 ? 1 : norm <= 2 ? 2 : norm <= 2.5 ? 2.5 : norm <= 5 ? 5 : 10) * mag;

  const lo = Math.max(0, Math.floor((min - span * 0.15) / step) * step);
  const hi = Math.ceil((max + span * 0.15) / step) * step;

  const ticks: number[] = [];
  for (let v = lo; v <= hi + step * 0.001; v += step) ticks.push(v);
  return { ticks, lo, hi };
}
