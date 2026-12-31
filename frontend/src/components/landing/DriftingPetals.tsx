import { useRef } from 'react';
import { useScrollFrame } from '../../lib/useScrollFrame';

const COUNT = 9;
const spread = (i: number, step: number) => (i * step) % 1;

/** Cánh hoa rơi theo nhịp cuộn; cánh lớn ở gần nên rơi nhanh và mờ hơn. */
const PETALS = Array.from({ length: COUNT }, (_, i) => {
  const near = spread(i, 0.618);
  return {
    x: 48 + spread(i, 0.381) * 52,
    start: spread(i, 0.727),
    speed: 0.25 + near * 0.55,
    size: 9 + near * 17,
    blur: near > 0.85 ? 2.5 : 0,
    isAqua: i % 3 === 0,
  };
});

export function DriftingPetals() {
  const layer = useRef<HTMLDivElement>(null);

  useScrollFrame(() => {
    if (!layer.current) return;
    const { innerWidth: width, innerHeight: height, scrollY } = window;
    PETALS.forEach((petal, i) => {
      const fallen = petal.start * 1.2 + (scrollY / height) * petal.speed;
      const y = (fallen % 1.2) - 0.1;
      const sway = Math.sin(fallen * 5 + i) * 0.045;
      const element = layer.current?.children[i] as HTMLElement;
      element.style.transform = `translate3d(${((petal.x / 100 + sway) * width).toFixed(1)}px,${(y * height).toFixed(1)}px,0) rotate(${(fallen * 260 + i * 47).toFixed(1)}deg)`;
    });
  });

  return (
    <div className="landing-petals" aria-hidden="true">
      <div ref={layer}>
        {PETALS.map((petal, i) => (
          <span key={i} style={{ width: petal.size, height: petal.size, filter: petal.blur ? `blur(${petal.blur}px)` : undefined }}>
            <i data-tone={petal.isAqua ? 'aqua' : 'coral'} style={{ animationDelay: `${-i * 0.9}s` }} />
          </span>
        ))}
      </div>
    </div>
  );
}
