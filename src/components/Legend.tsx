export type LegendItem = { name: string; color: string; shape?: 'line' | 'rect' };

/** 시리즈가 둘 이상이면 범례는 항상 있다 — 정체성이 색에만 걸리지 않도록. */
export function Legend({ items }: { items: LegendItem[] }) {
  return (
    <ul className="legend">
      {items.map((item) => (
        <li key={item.name}>
          <span
            className={item.shape === 'rect' ? 'key-rect' : 'key-line'}
            style={{ background: item.color }}
            aria-hidden="true"
          />
          {item.name}
        </li>
      ))}
    </ul>
  );
}
