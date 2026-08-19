import { useState } from 'react';
import { Tooltip, type TooltipState } from './Tooltip';
import { compactAxis, longMonth, niceDomain, shortMonth } from '../lib/format';
import { useMeasure } from '../lib/useMeasure';

export type LineSeries = { key: string; name: string; color: string; values: number[] };

type Props = {
  labels: string[]; // YYYY-MM
  series: LineSeries[];
  format: (v: number) => string;
  /** 끝점에 값을 직접 붙일 시리즈 키(선택적 라벨링 — 모든 점에 숫자를 달지 않는다). */
  labelledKey?: string;
};

const PLOT_H = 220;
const AXIS_H = 26;
const H = PLOT_H + AXIS_H;
const PAD_L = 52;
const PAD_T = 14;

export function LineChart({ labels, series, format, labelledKey }: Props) {
  const { ref, width } = useMeasure<HTMLDivElement>(720);
  const [tip, setTip] = useState<TooltipState>(null);
  const [active, setActive] = useState<number | null>(null);

  const W = Math.max(320, width);
  // 끝점 직접 라벨 자리 — 좁은 화면에서는 라벨을 접고 여백도 줄인다
  const showEndLabel = W >= 480;
  const padR = showEndLabel ? 78 : 16;

  const all = series.flatMap((s) => s.values);
  const { ticks, lo, hi } = niceDomain(Math.min(...all), Math.max(...all));

  const innerW = W - PAD_L - padR;
  const px = (i: number) =>
    PAD_L + (labels.length === 1 ? innerW / 2 : (i / (labels.length - 1)) * innerW);
  const py = (v: number) => PAD_T + (1 - (v - lo) / (hi - lo || 1)) * (PLOT_H - PAD_T);

  const show = (index: number) => {
    setActive(index);
    setTip({
      x: px(index),
      y: Math.min(...series.map((s) => py(s.values[index]))),
      title: longMonth(labels[index]),
      rows: series.map((s) => ({ name: s.name, value: format(s.values[index]), color: s.color })),
    });
  };

  const hide = () => {
    setActive(null);
    setTip(null);
  };

  const onMove = (e: React.PointerEvent<SVGSVGElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const ratio = (e.clientX - rect.left - PAD_L) / innerW;
    show(Math.max(0, Math.min(labels.length - 1, Math.round(ratio * (labels.length - 1)))));
  };

  const onKey = (e: React.KeyboardEvent<SVGSVGElement>) => {
    if (e.key !== 'ArrowRight' && e.key !== 'ArrowLeft') return;
    e.preventDefault();
    show(
      Math.max(
        0,
        Math.min(labels.length - 1, (active ?? labels.length - 1) + (e.key === 'ArrowRight' ? 1 : -1)),
      ),
    );
  };

  // x축 라벨은 촘촘하면 겹치므로 폭에 맞춰 간격을 둔다
  const step = Math.max(1, Math.ceil(labels.length / Math.max(3, Math.floor(innerW / 58))));

  return (
    <div className="chart" ref={ref}>
      <svg
        width={W}
        height={H}
        viewBox={`0 0 ${W} ${H}`}
        role="img"
        aria-label={`월별 ${series.map((s) => s.name).join(', ')} 추이. 값은 표 보기에서도 확인할 수 있습니다.`}
        tabIndex={0}
        onPointerMove={onMove}
        onPointerLeave={hide}
        onBlur={hide}
        onKeyDown={onKey}
      >
        {ticks.map((t) => (
          <g key={t}>
            <line x1={PAD_L} x2={W - padR} y1={py(t)} y2={py(t)} stroke="var(--grid)" strokeWidth={1} />
            <text className="tick-text" x={PAD_L - 8} y={py(t)} textAnchor="end" dominantBaseline="middle">
              {compactAxis(t)}
            </text>
          </g>
        ))}

        <line x1={PAD_L} x2={W - padR} y1={py(lo)} y2={py(lo)} stroke="var(--axis)" strokeWidth={1} />

        {labels.map((label, i) =>
          i % step === 0 || i === labels.length - 1 ? (
            <text key={label} className="tick-text" x={px(i)} y={PLOT_H + 16} textAnchor="middle">
              {shortMonth(label)}
            </text>
          ) : null,
        )}

        {active !== null ? (
          <line x1={px(active)} x2={px(active)} y1={PAD_T} y2={py(lo)} stroke="var(--axis)" strokeWidth={1} />
        ) : null}

        {series.map((s) => (
          <path
            key={s.key}
            d={s.values.map((v, i) => `${i ? 'L' : 'M'}${px(i).toFixed(1)},${py(v).toFixed(1)}`).join(' ')}
            fill="none"
            stroke={s.color}
            strokeWidth={2}
            strokeLinejoin="round"
            strokeLinecap="round"
          />
        ))}

        {series.map((s) => {
          const last = s.values.length - 1;
          const labelled = showEndLabel && (labelledKey ? s.key === labelledKey : true);
          return (
            <g key={`${s.key}-end`}>
              <circle
                cx={px(last)}
                cy={py(s.values[last])}
                r={4}
                fill={s.color}
                stroke="var(--surface-1)"
                strokeWidth={2}
              />
              {labelled ? (
                <text className="mark-label" x={px(last) + 10} y={py(s.values[last])} dominantBaseline="middle">
                  {format(s.values[last])}
                </text>
              ) : null}
            </g>
          );
        })}

        {active !== null
          ? series.map((s) => (
              <circle
                key={`${s.key}-active`}
                cx={px(active)}
                cy={py(s.values[active])}
                r={4}
                fill={s.color}
                stroke="var(--surface-1)"
                strokeWidth={2}
              />
            ))
          : null}
      </svg>
      <Tooltip state={tip} />
    </div>
  );
}
