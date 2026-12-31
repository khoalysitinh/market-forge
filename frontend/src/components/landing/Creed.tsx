import type { CSSProperties } from 'react';
import { useScrollTime } from '../../lib/useScrollTime';

const WORDS = 'Good thinking can still lose. Luck can still win. Practice is how you learn to tell them apart.'.split(' ');

/** Từng chữ sáng lên theo nhịp cuộn. */
export function Creed() {
  const line = useScrollTime<HTMLParagraphElement>();

  return (
    <p ref={line} className="landing-shell landing-creed" style={{ '--count': WORDS.length } as CSSProperties}>
      {WORDS.map((word, i) => <span key={i} style={{ '--i': i } as CSSProperties}>{word} </span>)}
    </p>
  );
}
