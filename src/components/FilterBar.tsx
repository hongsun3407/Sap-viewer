import { CATEGORIES, REGIONS } from '../data/dataset';
import type { Filters } from '../lib/aggregate';

const RANGES = [
  { months: 6, label: '최근 6개월' },
  { months: 12, label: '최근 12개월' },
  { months: 24, label: '최근 24개월' },
];

type Props = {
  value: Filters;
  onChange: (next: Filters) => void;
  theme: 'light' | 'dark';
  onToggleTheme: () => void;
};

/** 필터는 차트 카드 밖 한 줄에 모여 아래 모든 것을 같은 기준으로 스코프한다. */
export function FilterBar({ value, onChange, theme, onToggleTheme }: Props) {
  return (
    <div className="filterbar">
      <label className="field">
        <span>기간</span>
        <div className="segmented" role="group" aria-label="기간 선택">
          {RANGES.map((r) => (
            <button
              key={r.months}
              type="button"
              aria-pressed={value.months === r.months}
              onClick={() => onChange({ ...value, months: r.months })}
            >
              {r.label}
            </button>
          ))}
        </div>
      </label>

      <label className="field">
        <span>지역</span>
        <select
          value={value.region}
          onChange={(e) => onChange({ ...value, region: e.target.value as Filters['region'] })}
        >
          <option value="전체">전체 지역</option>
          {REGIONS.map((r) => (
            <option key={r} value={r}>
              {r}
            </option>
          ))}
        </select>
      </label>

      <label className="field">
        <span>제품군</span>
        <select
          value={value.category}
          onChange={(e) => onChange({ ...value, category: e.target.value as Filters['category'] })}
        >
          <option value="전체">전체 제품군</option>
          {CATEGORIES.map((c) => (
            <option key={c} value={c}>
              {c}
            </option>
          ))}
        </select>
      </label>

      <span className="spacer" />

      <button type="button" className="ghost-button" onClick={onToggleTheme}>
        {theme === 'dark' ? '라이트 모드' : '다크 모드'}
      </button>
    </div>
  );
}
