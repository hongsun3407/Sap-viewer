import { useState } from 'react';
import { Tooltip, type TooltipState } from './Tooltip';
import { compactAxis, longMonth, niceTicks, shortMonth } from '../lib/format';
import { useMeasure } from '../lib/useMeasure';

type Props = {
  labels: string[];
  keys: string[];
  colors: string[];
  rows: { parts: number[]; total: number }[];
  format: (v: number) => string;
};

const PLOT_H = 260;
const AXIS_H = 26;
const H = PLOT_H + AXIS_H;
const PAD_L = 56;
const PAD_R = 16;
const PAD_T = 22; // 마지막 막대 합계 라벨 자리
const MAX_BAR = 24;
const GAP = 2; // 표면색으로 벌어지는 간격 — 테두리를 그리지 않는다

export function StackedBarChart({ labels, keys, colors, rows, format }: Props) {
  const { ref, width } = useMeasure<HTMLDivElement>(1080);
  const [tip, setTip] = useState<TooltipState>(null);
  const [active, setActive] = useState<number | null>(null);

  const W = Math.max(320, width);
  // 좁은 폭에서는 합계 직접 라벨이 범례와 부딪힌다 — 툴팁과 표 보기가 값을 나른다
  const showTotalLabel = W >= 520;
  const max = Math.max(...rows.map((r) => r.total), 0);
  const ticks = niceTicks(max);
  const top = ticks[ticks.length - 1] || 1;

  const innerW = W - PAD_L - PAD_R;
  const band = innerW / Math.max(1, labels.length);
  const barW = Math.min(MAX_BAR, band * 0.68);
  const cx = (i: number) => PAD_L + band * (i + 0.5);
  const py = (v: number) => PAD_T + (1 - v / top) * (PLOT_H - PAD_T);

  const show = (i: number) => {
    setActive(i);
    setTip({
      x: cx(i),
      y: py(rows[i].total),
      title: longMonth(labels[i]),
      rows: [
        ...keys.map((k, ki) => ({ name: k, value: format(rows[i].parts[ki]), color: colors[ki] })),
        { name: '합계', value: format(rows[i].total) },
      ],
    });
  };

  const hide = () => {
    setActive(null);
    setTip(null);
  };

  const step = Math.max(1, Math.ceil(labels.length / Math.max(3, Math.floor(innerW / 52))));
  const lastIdx = rows.length - 1;

  return (
    <div className="chart" ref={ref}>
      <svg
        width={W}
        height={H}
        viewBox={`0 0 ${W} ${H}`}
        role="img"
        aria-label="월별 제품군 구성. 각 구간의 값은 표 보기에서 확인할 수 있습니다."
      >
        {ticks.map((t) => (
          <g key={t}>
            <line x1={PAD_L} x2={W - PAD_R} y1={py(t)} y2={py(t)} stroke="var(--grid)" strokeWidth={1} />
            <text className="tick-text" x={PAD_L - 8} y={py(t)} textAnchor="end" dominantBaseline="middle">
              {compactAxis(t)}
            </text>
          </g>
        ))}
        <line x1={PAD_L} x2={W - PAD_R} y1={py(0)} y2={py(0)} stroke="var(--axis)" strokeWidth={1} />

        {rows.map((row, i) => {
          let cursor = 0;
          const x = cx(i) - barW / 2;
          const dim = active !== null && active !== i;
          return (
            <g key={labels[i]} opacity={dim ? 0.55 : 1}>
              {row.parts.map((value, ki) => {
                const y0 = py(cursor);
                cursor += value;
                const y1 = py(cursor);
                const isTop = ki === row.parts.length - 1;
                // 위쪽 2px는 다음 구간과의 간격으로 비워 둔다
                const h = Math.max(0, y0 - y1 - (isTop ? 0 : GAP));
                if (h <= 0) return null;
                const yTop = y0 - h;
                const r = Math.min(4, h, barW / 2);
                const d = isTop
                  ? `M${x},${y0} V${yTop + r} a${r},${r} 0 0 1 ${r},${-r} H${x + barW - r} a${r},${r} 0 0 1 ${r},${r} V${y0} Z`
                  : `M${x},${yTop} h${barW} v${h} h${-barW} Z`;
                return <path key={keys[ki]} d={d} fill={colors[ki]} />;
              })}
              {i === lastIdx && showTotalLabel ? (
                <text className="mark-label" x={cx(i)} y={py(row.total) - 9} textAnchor="middle">
                  {format(row.total)}
                </text>
              ) : null}
              <rect
                data-hit
                tabIndex={0}
                role="button"
                aria-label={`${longMonth(labels[i])} 합계 ${format(row.total)}`}
                x={cx(i) - band / 2}
                y={0}
                width={band}
                height={PLOT_H}
                fill="transparent"
                onPointerEnter={() => show(i)}
                onFocus={() => show(i)}
                onPointerLeave={hide}
                onBlur={hide}
              />
            </g>
          );
        })}

        {labels.map((label, i) =>
          i % step === 0 || i === labels.length - 1 ? (
            <text key={label} className="tick-text" x={cx(i)} y={PLOT_H + 16} textAnchor="middle">
              {shortMonth(label)}
            </text>
          ) : null,
        )}
      </svg>
      <Tooltip state={tip} />
    </div>
  );
}
