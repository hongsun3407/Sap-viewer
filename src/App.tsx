import { useDeferredValue, useEffect, useMemo, useState } from 'react';
import { FilterBar } from './components/FilterBar';
import { ChartCard } from './components/ChartCard';
import { Legend } from './components/Legend';
import { LineChart } from './components/LineChart';
import { BarChart } from './components/BarChart';
import { StackedBarChart } from './components/StackedBarChart';
import { DataTable, type Column } from './components/DataTable';
import { Delta, Sparkline, StatTile } from './components/Stats';
import { StatusBadge } from './components/StatusBadge';
import { MONTHS, ORDERS, STATUS_LABEL, type OrderRow } from './data/dataset';
import {
  byCategory,
  byCategoryStack,
  byMonth,
  byRegion,
  delta,
  sliceData,
  sum,
  type Filters,
  type MonthPoint,
  type NamedValue,
} from './lib/aggregate';
import { compactWon, formatCount, formatWon, longMonth } from './lib/format';

const SERIES = ['var(--series-1)', 'var(--series-2)', 'var(--series-3)', 'var(--series-4)'];

function useTheme() {
  const [theme, setTheme] = useState<'light' | 'dark'>(() =>
    typeof window !== 'undefined' && window.matchMedia('(prefers-color-scheme: dark)').matches
      ? 'dark'
      : 'light',
  );
  useEffect(() => {
    document.documentElement.dataset.theme = theme;
  }, [theme]);
  return { theme, toggle: () => setTheme((t) => (t === 'dark' ? 'light' : 'dark')) };
}

export default function App() {
  const [filters, setFilters] = useState<Filters>({ months: 12, region: '전체', category: '전체' });
  const applied = useDeferredValue(filters);
  const stale = applied !== filters; // 리페치 중에는 이전 렌더를 흐리게 유지
  const { theme, toggle } = useTheme();

  const slice = useMemo(() => sliceData(applied), [applied]);
  const monthly = useMemo<MonthPoint[]>(() => byMonth(slice), [slice]);
  const regional = useMemo<NamedValue[]>(() => byRegion(slice), [slice]);
  const categorical = useMemo<NamedValue[]>(() => byCategory(slice), [slice]);
  const stack = useMemo(() => byCategoryStack(slice), [slice]);

  const revenue = sum(slice.facts, (f) => f.revenue);
  const target = sum(slice.facts, (f) => f.target);
  const orders = sum(slice.facts, (f) => f.orders);
  const prevRevenue = sum(slice.prevFacts, (f) => f.revenue);
  const prevOrders = sum(slice.prevFacts, (f) => f.orders);
  const aov = orders ? revenue / orders : 0;
  const prevAov = prevOrders ? prevRevenue / prevOrders : 0;
  const attainment = target ? (revenue / target) * 100 : 0;
  const periodLabel = `이전 ${applied.months}개월`;

  const orderRows = useMemo(() => {
    const monthSet = new Set(slice.months);
    return ORDERS.filter(
      (o) =>
        monthSet.has(o.month) &&
        (applied.region === '전체' || o.region === applied.region) &&
        (applied.category === '전체' || o.category === applied.category),
    ).slice(0, 40);
  }, [slice.months, applied.region, applied.category]);

  const labels = slice.months;
  const breakdown =
    applied.region === '전체'
      ? { title: '지역별 매출', axis: '지역', rows: regional }
      : { title: `${applied.region} 제품군별 매출`, axis: '제품군', rows: categorical };

  const orderColumns: Column<OrderRow>[] = [
    { key: 'id', header: '수주번호', render: (r) => r.id },
    { key: 'customer', header: '고객사', render: (r) => r.customer },
    { key: 'region', header: '지역', render: (r) => r.region },
    { key: 'category', header: '제품군', render: (r) => r.category },
    { key: 'month', header: '수주월', render: (r) => longMonth(r.month) },
    { key: 'amount', header: '금액', align: 'right', render: (r) => formatWon(r.amount) },
    { key: 'status', header: '상태', render: (r) => <StatusBadge status={r.status} /> },
  ];

  return (
    <div className="app">
      <header className="masthead">
        <div>
          <h1>SAP Viewer — 영업 운영 대시보드</h1>
          <p>
            수주·매출·납기 현황을 한 화면에서 확인합니다. 데이터 구간 {longMonth(MONTHS[0])} ~{' '}
            {longMonth(MONTHS[MONTHS.length - 1])}.
          </p>
        </div>
      </header>

      <FilterBar value={filters} onChange={setFilters} theme={theme} onToggleTheme={toggle} />

      <div className="grid">
        <section className="card span-6">
          <div className="viz-body" data-stale={stale ? 'true' : 'false'}>
            <div className="hero-label">총 매출 · 최근 {applied.months}개월</div>
            <div className="hero-value">{compactWon(revenue)}</div>
            <div className="hero-sub">
              <Delta value={delta(revenue, prevRevenue)} since={periodLabel} />
            </div>

            <div style={{ marginTop: 18 }}>
              <div className="stat-label">
                목표 달성률 <strong style={{ color: 'var(--text-primary)' }}>{attainment.toFixed(1)}%</strong>{' '}
                · 목표 {compactWon(target)}
              </div>
              <div
                className="meter-track"
                role="meter"
                aria-valuenow={Number(attainment.toFixed(1))}
                aria-valuemin={0}
                aria-valuemax={120}
                aria-label="목표 달성률"
              >
                <div
                  className="meter-fill"
                  style={{
                    width: `${Math.min(100, (attainment / 120) * 100)}%`,
                    background: 'var(--seq-450)',
                  }}
                />
              </div>
            </div>
          </div>
        </section>

        <StatTile
          label={`수주 건수 · 최근 ${applied.months}개월`}
          value={`${formatCount(orders)}건`}
          delta={<Delta value={delta(orders, prevOrders)} since={periodLabel} />}
          spark={<Sparkline values={monthly.map((m) => m.orders)} color="var(--series-1)" />}
        />

        <StatTile
          label="평균 수주 금액"
          value={compactWon(aov)}
          delta={<Delta value={delta(aov, prevAov)} since={periodLabel} />}
          spark={
            <Sparkline
              values={monthly.map((m) => (m.orders ? m.revenue / m.orders : 0))}
              color="var(--series-1)"
            />
          }
        />

        <ChartCard
          className="span-8"
          stale={stale}
          title="월별 매출과 목표"
          subtitle="같은 축, 같은 단위(원)로 나란히 봅니다."
          legend={
            <Legend
              items={[
                { name: '매출', color: SERIES[0] },
                { name: '목표', color: SERIES[1] },
              ]}
            />
          }
          chart={
            <LineChart
              labels={labels}
              format={compactWon}
              labelledKey="revenue"
              series={[
                { key: 'revenue', name: '매출', color: SERIES[0], values: monthly.map((m) => m.revenue) },
                { key: 'target', name: '목표', color: SERIES[1], values: monthly.map((m) => m.target) },
              ]}
            />
          }
          table={
            <DataTable
              caption="월별 매출과 목표"
              rows={monthly}
              columns={[
                { key: 'month', header: '월', render: (r: MonthPoint) => longMonth(r.month) },
                { key: 'revenue', header: '매출', align: 'right', render: (r: MonthPoint) => formatWon(r.revenue) },
                { key: 'target', header: '목표', align: 'right', render: (r: MonthPoint) => formatWon(r.target) },
                {
                  key: 'rate',
                  header: '달성률',
                  align: 'right',
                  render: (r: MonthPoint) => `${((r.revenue / r.target) * 100).toFixed(1)}%`,
                },
              ]}
            />
          }
        />

        <ChartCard
          className="span-4"
          stale={stale}
          title={breakdown.title}
          subtitle={`최근 ${applied.months}개월 누계`}
          chart={
            breakdown.rows.length > 1 ? (
              <BarChart rows={breakdown.rows} color={SERIES[0]} format={compactWon} valueLabel="매출" />
            ) : (
              // 막대 하나짜리 막대그래프는 차트가 아니라 숫자다
              <div>
                <div className="stat-label">{breakdown.rows[0]?.name ?? '해당 없음'}</div>
                <div className="stat-value">{compactWon(breakdown.rows[0]?.value ?? 0)}</div>
                <span className="hero-sub">필터에 걸린 항목이 하나뿐입니다.</span>
              </div>
            )
          }
          table={
            <DataTable
              caption={breakdown.title}
              rows={breakdown.rows}
              columns={[
                { key: 'name', header: breakdown.axis, render: (r: NamedValue) => r.name },
                { key: 'value', header: '매출', align: 'right', render: (r: NamedValue) => formatWon(r.value) },
                {
                  key: 'share',
                  header: '비중',
                  align: 'right',
                  render: (r: NamedValue) => `${((r.value / (revenue || 1)) * 100).toFixed(1)}%`,
                },
              ]}
            />
          }
        />

        <ChartCard
          className="span-12"
          stale={stale}
          title="월별 제품군 구성"
          subtitle="막대 하나가 그 달의 매출 전체이고, 구간이 제품군입니다."
          legend={
            <Legend items={stack.keys.map((k, i) => ({ name: k, color: SERIES[i], shape: 'rect' }))} />
          }
          chart={
            <StackedBarChart
              labels={labels}
              keys={stack.keys}
              colors={SERIES}
              rows={stack.rows}
              format={compactWon}
            />
          }
          table={
            <DataTable
              caption="월별 제품군 구성"
              rows={stack.rows}
              columns={[
                { key: 'month', header: '월', render: (r) => longMonth(r.month) },
                ...stack.keys.map((k, ki) => ({
                  key: k,
                  header: k,
                  align: 'right' as const,
                  render: (r: { parts: number[] }) => formatWon(r.parts[ki]),
                })),
                { key: 'total', header: '합계', align: 'right' as const, render: (r) => formatWon(r.total) },
              ]}
            />
          }
        />

        <section className="card span-12">
          <div className="card-head">
            <div>
              <h2>최근 수주 현황</h2>
              <p>필터에 걸린 기간·지역·제품군의 수주 건 중 최대 40건.</p>
            </div>
          </div>
          <div className="viz-body" data-stale={stale ? 'true' : 'false'}>
            <DataTable
              caption="최근 수주 현황"
              rows={orderRows}
              columns={orderColumns}
              footer={
                <tr>
                  <td colSpan={5}>표시 {orderRows.length}건</td>
                  <td className="num">{formatWon(sum(orderRows, (r) => r.amount))}</td>
                  <td>
                    납기 지연 {orderRows.filter((r) => r.status === 'critical').length}건
                  </td>
                </tr>
              }
            />
          </div>
        </section>
      </div>

      <p className="footnote">
        표시 데이터는 데모용으로 생성된 값입니다. 상태 구분: {Object.values(STATUS_LABEL).join(' · ')}.
      </p>
    </div>
  );
}
