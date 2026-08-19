import { useId, useState, type ReactNode } from 'react';

type Props = {
  title: string;
  subtitle?: string;
  className?: string;
  stale?: boolean;
  chart: ReactNode;
  table: ReactNode;
  legend?: ReactNode;
};

/**
 * 차트 카드 껍데기. 모든 차트는 같은 값을 읽을 수 있는 "표 보기" 쌍둥이를
 * 갖는다 — 색이나 호버에 값이 갇히지 않도록.
 */
export function ChartCard({ title, subtitle, className, stale, chart, table, legend }: Props) {
  const [asTable, setAsTable] = useState(false);
  const bodyId = useId();

  return (
    <section className={`card ${className ?? ''}`}>
      <div className="card-head">
        <div>
          <h2>{title}</h2>
          {subtitle ? <p>{subtitle}</p> : null}
        </div>
        <button
          type="button"
          className="link-button"
          aria-expanded={asTable}
          aria-controls={bodyId}
          onClick={() => setAsTable((v) => !v)}
        >
          {asTable ? '차트 보기' : '표 보기'}
        </button>
      </div>
      <div className="viz-body" id={bodyId} data-stale={stale ? 'true' : 'false'}>
        {asTable ? table : (
          <>
            {legend}
            {chart}
          </>
        )}
      </div>
    </section>
  );
}
