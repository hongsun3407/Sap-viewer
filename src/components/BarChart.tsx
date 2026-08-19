import { useState } from 'react';
import { Tooltip, type TooltipState } from './Tooltip';
import { useMeasure } from '../lib/useMeasure';

type Props = {
  rows: { name: string; value: number }[];
  color: string;
  format: (v: number) => string;
  valueLabel: string;
};

const ROW_H = 40;
const BAR_H = 22; // ≤ 24px — 슬롯을 꽉 채우지 않고 여백을 남긴다
const PAD_L = 74;
const PAD_R = 72; // 막대 끝 값 라벨 자리

/** 가로 막대 — 단일 시리즈이므로 범례 없이 제목이 무엇을 그렸는지 말한다. */
export function BarChart({ rows, color, format, valueLabel }: Props) {
  const { ref, width } = useMeasure<HTMLDivElement>(380);
  const [tip, setTip] = useState<TooltipState>(null);
  const [active, setActive] = useState<number | null>(null);

  const W = Math.max(280, width);
  const H = rows.length * ROW_H + 8;
  const max = Math.max(...rows.map((r) => r.value), 0) || 1;
  const innerW = Math.max(24, W - PAD_L - PAD_R);
  const barW = (v: number) => Math.max(2, (v / max) * innerW);

  const show = (i: number) => {
    setActive(i);
    setTip({
      x: PAD_L + barW(rows[i].value),
      y: i * ROW_H + 8,
      title: rows[i].name,
      rows: [{ name: valueLabel, value: format(rows[i].value), color }],
    });
  };

  const hide = () => {
    setActive(null);
    setTip(null);
  };

  return (
    <div className="chart" ref={ref}>
      <svg
        width={W}
        height={H}
        viewBox={`0 0 ${W} ${H}`}
        role="img"
        aria-label={`항목별 ${valueLabel}. 값은 표 보기에서도 확인할 수 있습니다.`}
      >
        {rows.map((row, i) => {
          const y = i * ROW_H + (ROW_H - BAR_H) / 2;
          const w = barW(row.value);
          const r = Math.min(4, w / 2);
          // 데이터 끝만 둥글게, 기준선 쪽은 각지게
          const d = `M${PAD_L},${y} H${PAD_L + w - r} a${r},${r} 0 0 1 ${r},${r} V${y + BAR_H - r} a${r},${r} 0 0 1 ${-r},${r} H${PAD_L} Z`;
          return (
            <g key={row.name}>
              <text className="tick-text" x={PAD_L - 10} y={y + BAR_H / 2} textAnchor="end" dominantBaseline="middle">
                {row.name}
              </text>
              <path d={d} fill={color} opacity={active === null || active === i ? 1 : 0.55} />
              <text className="mark-label" x={PAD_L + w + 8} y={y + BAR_H / 2} dominantBaseline="middle">
                {format(row.value)}
              </text>
              <rect
                data-hit
                tabIndex={0}
                role="button"
                aria-label={`${row.name} ${format(row.value)}`}
                x={0}
                y={i * ROW_H}
                width={W}
                height={ROW_H}
                fill="transparent"
                onPointerEnter={() => show(i)}
                onFocus={() => show(i)}
                onPointerLeave={hide}
                onBlur={hide}
              />
            </g>
          );
        })}
        <line x1={PAD_L} x2={PAD_L} y1={0} y2={H - 8} stroke="var(--axis)" strokeWidth={1} />
      </svg>
      <Tooltip state={tip} />
    </div>
  );
}
