import {
  CATEGORIES,
  FACTS,
  MONTHS,
  REGIONS,
  type Category,
  type Fact,
  type Region,
} from '../data/dataset';

export type Filters = {
  months: number; // 최근 N개월
  region: Region | '전체';
  category: Category | '전체';
};

export type Slice = {
  facts: Fact[];
  months: string[];
  prevFacts: Fact[]; // 직전 동일 길이 구간 (증감 비교용)
};

export function sliceData(filters: Filters): Slice {
  const months = MONTHS.slice(-filters.months);
  const prevMonths = MONTHS.slice(-filters.months * 2, -filters.months);
  const monthSet = new Set(months);
  const prevSet = new Set(prevMonths);

  const matches = (f: Fact) =>
    (filters.region === '전체' || f.region === filters.region) &&
    (filters.category === '전체' || f.category === filters.category);

  return {
    months,
    facts: FACTS.filter((f) => monthSet.has(f.month) && matches(f)),
    prevFacts: FACTS.filter((f) => prevSet.has(f.month) && matches(f)),
  };
}

export const sum = <T>(rows: T[], pick: (row: T) => number): number =>
  rows.reduce((acc, row) => acc + pick(row), 0);

/** 증감률(%). 이전 값이 0이면 비교 불가로 null. */
export function delta(current: number, previous: number): number | null {
  if (!previous) return null;
  return ((current - previous) / previous) * 100;
}

export type MonthPoint = { month: string; revenue: number; target: number; orders: number };

export function byMonth(slice: Slice): MonthPoint[] {
  return slice.months.map((month) => {
    const rows = slice.facts.filter((f) => f.month === month);
    return {
      month,
      revenue: sum(rows, (r) => r.revenue),
      target: sum(rows, (r) => r.target),
      orders: sum(rows, (r) => r.orders),
    };
  });
}

export type NamedValue = { name: string; value: number };

export function byRegion(slice: Slice): NamedValue[] {
  return REGIONS.map((region) => ({
    name: region,
    value: sum(
      slice.facts.filter((f) => f.region === region),
      (f) => f.revenue,
    ),
  }))
    .filter((row) => row.value > 0)
    .sort((a, b) => b.value - a.value);
}

export function byCategory(slice: Slice): NamedValue[] {
  return CATEGORIES.map((category) => ({
    name: category,
    value: sum(
      slice.facts.filter((f) => f.category === category),
      (f) => f.revenue,
    ),
  }))
    .filter((row) => row.value > 0)
    .sort((a, b) => b.value - a.value);
}

export type StackPoint = { month: string; parts: number[]; total: number };

/** 월 × 제품군 스택. parts 순서는 CATEGORIES 순서를 그대로 따른다(색이 항목을 따라가도록). */
export function byCategoryStack(slice: Slice): { keys: Category[]; rows: StackPoint[] } {
  const keys = CATEGORIES.filter(
    (c) => slice.facts.some((f) => f.category === c && f.revenue > 0),
  );

  const rows = slice.months.map((month) => {
    const parts = keys.map((c) =>
      sum(
        slice.facts.filter((f) => f.month === month && f.category === c),
        (f) => f.revenue,
      ),
    );
    return { month, parts, total: parts.reduce((a, b) => a + b, 0) };
  });

  return { keys, rows };
}
