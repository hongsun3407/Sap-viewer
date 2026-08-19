/**
 * 데모용 영업 데이터. 시드 기반으로 결정적으로 생성하므로
 * 새로고침해도 숫자가 흔들리지 않는다. 실제 서비스에서는
 * 이 모듈만 API 호출로 교체하면 된다.
 */

export const REGIONS = ['수도권', '영남', '충청', '호남', '강원·제주'] as const;
export const CATEGORIES = ['전자부품', '산업기계', '소모품', '유지보수'] as const;

export type Region = (typeof REGIONS)[number];
export type Category = (typeof CATEGORIES)[number];

export type Fact = {
  month: string; // YYYY-MM
  region: Region;
  category: Category;
  revenue: number; // 원
  target: number; // 원
  orders: number;
};

export type OrderStatus = 'good' | 'warning' | 'serious' | 'critical';

export type OrderRow = {
  id: string;
  customer: string;
  region: Region;
  category: Category;
  month: string;
  amount: number;
  status: OrderStatus;
};

/** mulberry32 — 작고 결정적인 PRNG. */
function rng(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** 최신 달을 마지막으로 하는 YYYY-MM 배열. */
export function monthKeys(count: number, endYear = 2026, endMonth = 8): string[] {
  const out: string[] = [];
  for (let i = count - 1; i >= 0; i--) {
    const m = endMonth - 1 - i;
    const y = endYear + Math.floor(m / 12);
    const mm = ((m % 12) + 12) % 12;
    out.push(`${y}-${String(mm + 1).padStart(2, '0')}`);
  }
  return out;
}

export const MONTHS = monthKeys(48);

const REGION_WEIGHT: Record<Region, number> = {
  수도권: 1.0,
  영남: 0.62,
  충청: 0.41,
  호남: 0.33,
  '강원·제주': 0.18,
};

const CATEGORY_WEIGHT: Record<Category, number> = {
  전자부품: 1.0,
  산업기계: 0.74,
  소모품: 0.45,
  유지보수: 0.29,
};

function buildFacts(): Fact[] {
  const rand = rng(20260819);
  const facts: Fact[] = [];

  MONTHS.forEach((month, mi) => {
    // 완만한 성장 + 연말 성수기 + 소폭의 노이즈
    const growth = 1 + mi * 0.017;
    const seasonal = 1 + 0.14 * Math.sin(((mi + 2) / 12) * Math.PI * 2);

    for (const region of REGIONS) {
      for (const category of CATEGORIES) {
        const base = 240_000_000 * REGION_WEIGHT[region] * CATEGORY_WEIGHT[category];
        const noise = 0.88 + rand() * 0.26;
        const revenue = Math.round((base * growth * seasonal * noise) / 100_000) * 100_000;
        const target = Math.round((base * growth * 1.03) / 100_000) * 100_000;
        const orders = Math.max(3, Math.round(revenue / (7_400_000 + rand() * 2_600_000)));
        facts.push({ month, region, category, revenue, target, orders });
      }
    }
  });

  return facts;
}

export const FACTS: Fact[] = buildFacts();

const CUSTOMERS = [
  '한빛정밀',
  '대성머티리얼',
  '유진테크노',
  '남산일렉트릭',
  '세아플랜트',
  '금호산업기계',
  '태원산전',
  '벽산엔지니어링',
  '오성메탈',
  '삼우오토메이션',
  '동방물산',
  '가온컴포넌트',
];

const STATUS_POOL: OrderStatus[] = [
  'good',
  'good',
  'good',
  'warning',
  'warning',
  'serious',
  'critical',
];

function buildOrders(): OrderRow[] {
  const rand = rng(77021);
  const recent = MONTHS.slice(-6);
  const rows: OrderRow[] = [];

  for (let i = 0; i < 64; i++) {
    const month = recent[Math.floor(rand() * recent.length)];
    const region = REGIONS[Math.floor(rand() * REGIONS.length)];
    const category = CATEGORIES[Math.floor(rand() * CATEGORIES.length)];
    rows.push({
      id: `SO-${String(48210 + i * 7).padStart(5, '0')}`,
      customer: CUSTOMERS[Math.floor(rand() * CUSTOMERS.length)],
      region,
      category,
      month,
      amount: Math.round((12_000_000 + rand() * 148_000_000) / 100_000) * 100_000,
      status: STATUS_POOL[Math.floor(rand() * STATUS_POOL.length)],
    });
  }

  return rows.sort((a, b) => (a.month === b.month ? b.amount - a.amount : b.month.localeCompare(a.month)));
}

export const ORDERS: OrderRow[] = buildOrders();

export const STATUS_LABEL: Record<OrderStatus, string> = {
  good: '납품 완료',
  warning: '출고 대기',
  serious: '납기 임박',
  critical: '납기 지연',
};
