import { useEffect, useRef } from 'react';

/** Gọi `onFrame` tối đa một lần mỗi khung hình khi trang cuộn hoặc đổi cỡ. */
export function useScrollFrame(onFrame: () => void): void {
  const latest = useRef(onFrame);
  useEffect(() => {
    latest.current = onFrame;
  });

  useEffect(() => {
    let frameId = 0;
    const schedule = () => {
      frameId ||= requestAnimationFrame(() => {
        frameId = 0;
        latest.current();
      });
    };
    schedule();
    window.addEventListener('scroll', schedule, { passive: true });
    window.addEventListener('resize', schedule);
    return () => {
      cancelAnimationFrame(frameId);
      window.removeEventListener('scroll', schedule);
      window.removeEventListener('resize', schedule);
    };
  }, []);
}
