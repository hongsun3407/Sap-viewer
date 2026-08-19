import { useEffect, useRef, useState } from 'react';

/**
 * 컨테이너의 실제 픽셀 폭을 재서 SVG를 그 폭 그대로 그린다.
 * viewBox 스케일링에 맡기면 카드 폭에 따라 축·라벨 글자 크기가 제각각이 된다.
 */
export function useMeasure<T extends HTMLElement>(fallback = 640) {
  const ref = useRef<T>(null);
  const [width, setWidth] = useState(fallback);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const observer = new ResizeObserver(([entry]) => {
      const next = Math.round(entry.contentRect.width);
      if (next > 0) setWidth(next);
    });
    observer.observe(el);
    setWidth(Math.round(el.getBoundingClientRect().width) || fallback);
    return () => observer.disconnect();
  }, [fallback]);

  return { ref, width };
}
