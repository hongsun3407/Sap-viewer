export type TooltipRow = { name: string; value: string; color?: string };

export type TooltipState = { x: number; y: number; title: string; rows: TooltipRow[] } | null;

/**
 * 값이 먼저, 이름이 뒤 — 읽는 사람은 시리즈를 이미 알고 숫자를 원한다.
 * 이름은 항상 textContent로만 들어간다(문자열 결합 금지).
 */
export function Tooltip({ state }: { state: TooltipState }) {
  if (!state) return null;
  return (
    <div className="tooltip" role="presentation" style={{ left: state.x, top: state.y }}>
      <h4>{state.title}</h4>
      {state.rows.map((row) => (
        <div className="tooltip-row" key={row.name}>
          {row.color ? (
            <span className="key-line" style={{ background: row.color }} aria-hidden="true" />
          ) : null}
          <span className="name">{row.name}</span>
          <span className="value">{row.value}</span>
        </div>
      ))}
    </div>
  );
}
