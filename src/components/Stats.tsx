import type { ReactNode } from 'react';
import { formatPercent } from '../lib/format';

/** 방향 × "올라가면 좋은가"로 색이 정해진다. 화살표가 같이 붙어 색 단독이 아니다. */
export function Delta({
  value,
  since,
  upIsGood = true,
}: {
  value: number | null;
  since: string;
  upIsGood?: boolean;
}) {
  if (value === null) {
    return (
      <span className="delta" data-dir="flat">
        비교 불가 <small>({since})</small>
      </span>
    );
  }
  const flat = Math.abs(value) < 0.05;
  const good = value > 0 === upIsGood;
  const dir = flat ? 'flat' : good ? 'up' : 'down';
  return (
    <span className="delta" data-dir={dir}>
      <span aria-hidden="true">{flat ? '→' : value > 0 ? '▲' : '▼'}</span>
      {formatPercent(value)} <small>vs {since}</small>
    </span>
  );
}

/** 12포인트 스파크라인 — 지난 구간은 저채도, 마지막 구간만 강조색. */
export function Sparkline({ values, color }: { values: number[]; color: string }) {
  const w = 132;
  const h = 34;
  const pad = 3;
  if (values.length < 2) return null;

  const min = Math.min(...values);
  const max = Math.max(...values);
  const span = max - min || 1;
  const px = (i: number) => pad + (i / (values.length - 1)) * (w - pad * 2);
  const py = (v: number) => h - pad - ((v - min) / span) * (h - pad * 2);
  const path = values.map((v, i) => `${i ? 'L' : 'M'}${px(i).toFixed(1)},${py(v).toFixed(1)}`).join(' ');
  const lastIdx = values.length - 1;
  const tailPath = `M${px(lastIdx - 1).toFixed(1)},${py(values[lastIdx - 1]).toFixed(1)} L${px(
    lastIdx,
  ).toFixed(1)},${py(values[lastIdx]).toFixed(1)}`;

  return (
    <svg width={w} height={h} viewBox={`0 0 ${w} ${h}`} aria-hidden="true" focusable="false">
      <path d={path} fill="none" stroke="var(--de-emphasis)" strokeWidth={2} strokeLinejoin="round" strokeLinecap="round" />
      <path d={tailPath} fill="none" stroke={color} strokeWidth={2} strokeLinecap="round" />
      <circle cx={px(lastIdx)} cy={py(values[lastIdx])} r={4} fill={color} stroke="var(--surface-1)" strokeWidth={2} />
    </svg>
  );
}

export function StatTile({
  label,
  value,
  delta,
  spark,
  span = 'span-3',
}: {
  label: string;
  value: string;
  delta?: ReactNode;
  spark?: ReactNode;
  span?: string;
}) {
  return (
    <section className={`card ${span}`}>
      <div className="stat-label">{label}</div>
      <div className="stat-value">{value}</div>
      {delta}
      {spark ? <div style={{ marginTop: 8 }}>{spark}</div> : null}
    </section>
  );
}
