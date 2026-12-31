import { useRef, useState, type FormEvent } from 'react';

const STARTERS = ['That drop looks too fast.', 'Every bounce gets sold.', 'Honestly, I can’t tell.'] as const;
const MAX_CHARS = 140;

/** Khách tự niêm phong một câu rồi ảnh lùi ra cho thấy cả biểu đồ. Không gửi hay lưu gì. */
export function Hindsight() {
  const [draft, setDraft] = useState('');
  const [sealed, setSealed] = useState<string | null>(null);
  const field = useRef<HTMLTextAreaElement>(null);

  function handleSubmit(event: FormEvent) {
    event.preventDefault();
    const text = draft.trim();
    if (text) setSealed(text);
    else field.current?.focus();
  }

  function handleReset() {
    setDraft('');
    setSealed(null);
    requestAnimationFrame(() => field.current?.focus());
  }

  return (
    <section id="product" aria-labelledby="hindsight-heading" className="landing-section landing-shell">
      <header className="landing-intro">
        <h2 id="hindsight-heading" className="landing-heading" data-landing-reveal>
          <span><span>“I knew it.”</span></span> <span><span>Did you, though?</span></span>
        </h2>
        <p>Everyone says it once the chart is finished. Try saying it first.</p>
      </header>

      <div className="landing-try" data-sealed={sealed ? '' : undefined} data-landing-rise>
        <figure className="landing-screen">
          <img src="/images/landing-chart.webp" alt={sealed ? 'The price fell sharply, moved sideways, then climbed back.' : 'A close-up of the price falling sharply.'} width={1920} height={1280} loading="lazy" decoding="async" />
          <figcaption>Stock photo, for illustration only</figcaption>
        </figure>

        <div className="landing-try-panel" aria-live="polite">
          {sealed ? (
            <div className="landing-letter">
              <span className="landing-stamp" aria-hidden="true">Sealed</span>
              <p>You wrote, before you knew:</p>
              <blockquote>“{sealed}”</blockquote>
              <p>The chart moved on. Your words didn’t. In a real room, your friends would review them before anyone sees the rest.</p>
              <button type="button" className="landing-text-link" autoFocus onClick={handleReset}>Try again</button>
            </div>
          ) : (
            <form onSubmit={handleSubmit}>
              <label htmlFor="landing-guess">What happens next, and why?</label>
              <textarea ref={field} id="landing-guess" rows={3} maxLength={MAX_CHARS} value={draft} onChange={(event) => setDraft(event.target.value)} placeholder="I think…" />
              <div className="landing-starters">
                {STARTERS.map((text) => <button key={text} type="button" onClick={() => setDraft(text)}>{text}</button>)}
              </div>
              <button type="submit" className="tf-button landing-button">Seal it and look</button>
              <small>Stays on this page. Nothing is sent or saved.</small>
            </form>
          )}
        </div>
      </div>
    </section>
  );
}
