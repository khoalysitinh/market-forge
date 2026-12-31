import type { CSSProperties } from 'react';
import { useScrollTime } from '../../lib/useScrollTime';

/** Bốn phần của một quyết định, khớp thesis / invalidation / confidence mà API lưu. */
const PARTS = [
  { prompt: 'I expect', answer: 'the price to climb back', title: 'Make a call', note: 'Say what you think happens next. Out loud, in plain words.' },
  { prompt: 'because', answer: 'every dip is bought sooner', title: 'Give a reason', note: 'Something you can point at. “It feels right” doesn’t count.' },
  { prompt: 'I’m wrong if', answer: 'it makes a new low', title: 'Leave a way out', note: 'Decide what would change your mind now, while it’s easy.' },
  { prompt: 'How sure am I?', answer: '3 out of 5', title: 'Admit the doubt', note: 'Put a number on it. Later, you’ll see how honest it was.' },
] as const;

const at = (i: number) => ({ '--i': i }) as CSSProperties;

function Line({ index }: { index: 0 | 1 | 2 | 3 }) {
  const { prompt, answer } = PARTS[index];
  return (
    <p className="landing-letter-line" style={at(index)}>
      <span>{prompt}</span> <b>{answer}</b>
    </p>
  );
}

/** Một quyết định được viết, gấp lại và niêm phong theo nhịp cuộn. */
export function SealedLetter() {
  const film = useScrollTime<HTMLDivElement>();

  return (
    <section id="how-it-works" aria-labelledby="letter-heading" className="landing-section landing-decision">
      <header className="landing-shell">
        <h2 id="letter-heading" className="landing-heading" data-landing-reveal>
          <span><span>Stop the market.</span></span> <span><span>Start thinking.</span></span>
        </h2>
        <p>Everything in TraFyn starts with one honest decision, written down before anyone knows the answer.</p>
      </header>

      <div ref={film} className="landing-letter-film">
        <div className="landing-letter-stage">
          <div className="landing-dawn" aria-hidden="true" />
          <div className="landing-letter-desk">
            <div className="landing-letter-float">
              <div className="landing-letter-paper">
                <div className="landing-fold landing-fold-top"><Line index={0} /><i aria-hidden="true">To be opened together</i></div>
                <div className="landing-fold"><Line index={1} /><Line index={2} /></div>
                <div className="landing-fold landing-fold-bottom"><Line index={3} /><i aria-hidden="true" /></div>
                <img className="landing-seal" src="/images/landing-seal.webp" alt="" width={420} height={420} loading="lazy" decoding="async" />
              </div>
            </div>
            <ul className="landing-letter-notes">
              {PARTS.map((part, i) => (
                <li key={part.title} style={at(i)}><strong>{part.title}</strong>{part.note}</li>
              ))}
            </ul>
          </div>
          <div className="landing-letter-end">
            <h3>Sealed. Even you can’t change it.</h3>
            <p>Next, your group questions the thinking. Only then does the market move on and show what happened.</p>
          </div>
        </div>
      </div>
    </section>
  );
}
