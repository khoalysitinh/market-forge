import { useEffect, useRef, type RefObject } from 'react';

/** Thời gian (ms) để hiệu ứng đuổi kịp khoảng 63% quãng cuộn: lớn hơn thì mượt hơn nhưng trễ hơn. */
const EASE_MS = 130;

/**
 * Ghi `--t` lên phần tử: số màn hình đã cuộn kể từ khi mép trên của nó chạm đỉnh màn hình
 * (-1 là vừa ló ra ở đáy). Giá trị đuổi theo thanh cuộn nên lăn chuột từng nấc vẫn trôi êm.
 */
export function useScrollTime<T extends HTMLElement>(): RefObject<T | null> {
  const ref = useRef<T>(null);

  useEffect(() => {
    const element = ref.current;
    if (!element || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

    let frameId = 0;
    let previous = 0;
    let current: number | null = null;

    const tick = (now: number) => {
      const { top, height } = element.getBoundingClientRect();
      const target = Math.min(height / window.innerHeight, Math.max(-1, -top / window.innerHeight));
      const elapsed = previous ? Math.min(64, now - previous) : 16;
      current = current === null ? target : current + (target - current) * (1 - Math.exp(-elapsed / EASE_MS));
      const isSettled = Math.abs(target - current) < 0.0005;
      if (isSettled) current = target;
      element.style.setProperty('--t', current.toFixed(4));
      previous = isSettled ? 0 : now;
      frameId = isSettled ? 0 : requestAnimationFrame(tick);
    };
    const wake = () => {
      frameId ||= requestAnimationFrame(tick);
    };

    wake();
    window.addEventListener('scroll', wake, { passive: true });
    window.addEventListener('resize', wake);
    return () => {
      cancelAnimationFrame(frameId);
      window.removeEventListener('scroll', wake);
      window.removeEventListener('resize', wake);
    };
  }, []);

  return ref;
}
