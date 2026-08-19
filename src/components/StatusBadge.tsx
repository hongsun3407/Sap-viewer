import type { OrderStatus } from '../data/dataset';
import { STATUS_LABEL } from '../data/dataset';

const COLOR: Record<OrderStatus, string> = {
  good: '#0ca30c',
  warning: '#fab219',
  serious: '#ec835a',
  critical: '#d03b3b',
};

/** 상태는 아이콘 + 라벨과 함께 온다 — 색 단독으로 의미를 나르지 않는다. */
export function StatusBadge({ status }: { status: OrderStatus }) {
  const color = COLOR[status];
  return (
    <span className="badge">
      <svg width="14" height="14" viewBox="0 0 14 14" aria-hidden="true">
        {status === 'good' ? (
          <>
            <circle cx="7" cy="7" r="6" fill={color} />
            <path d="M4.2 7.2l1.9 1.9 3.7-3.9" fill="none" stroke="#fff" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
          </>
        ) : status === 'critical' ? (
          <>
            <circle cx="7" cy="7" r="6" fill={color} />
            <path d="M4.6 4.6l4.8 4.8M9.4 4.6l-4.8 4.8" stroke="#fff" strokeWidth="1.8" strokeLinecap="round" />
          </>
        ) : (
          <>
            <path d="M7 1.2l5.8 10.1H1.2z" fill={color} />
            <path d="M7 5v3.1" stroke="#3a2a05" strokeWidth="1.6" strokeLinecap="round" />
            <circle cx="7" cy="9.9" r="0.85" fill="#3a2a05" />
          </>
        )}
      </svg>
      {STATUS_LABEL[status]}
    </span>
  );
}
