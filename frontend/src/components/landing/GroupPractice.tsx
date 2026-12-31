import type { CSSProperties } from 'react';
import { useScrollTime } from '../../lib/useScrollTime';

const QUESTIONS = ['Is the reason clear?', 'What would prove it wrong?', 'Is that on the chart, or in your head?'] as const;

const FACTS = [
  { term: 'Small on purpose', detail: 'Best with three to six people who’ll actually read your plan.' },
  { term: 'Invite only', detail: 'Share a code. Nobody outside the room can see it.' },
  { term: 'Nothing gets rewritten', detail: 'Every plan and review stays in the room’s history.' },
] as const;

export function GroupPractice() {
  const scene = useScrollTime<HTMLElement>();

  return (
    <section ref={scene} id="community" aria-labelledby="community-heading" className="landing-section landing-shell landing-community">
      <div className="landing-table">
        <div className="landing-table-photo">
          <img src="/images/landing-table.webp" alt="Seen from above, a group works around one long table." width={1280} height={853} loading="lazy" decoding="async" />
        </div>
        <ul aria-label="Questions a group asks about every decision">
          {QUESTIONS.map((question, i) => <li key={question} style={{ '--i': i } as CSSProperties}>{question}</li>)}
        </ul>
      </div>
      <div id="about" className="landing-community-copy">
        <h2 id="community-heading" className="landing-heading" data-landing-reveal>
          <span><span>One chart.</span></span> <span><span>More than one view.</span></span>
        </h2>
        <p>You’ll miss something. So will everyone else, just not the same thing.</p>
        <dl>
          {FACTS.map((fact) => <div key={fact.term} data-landing-rise><dt>{fact.term}</dt><dd>{fact.detail}</dd></div>)}
        </dl>
        <a className="landing-text-link" href="/community/docs">Read the TraFyn guide <span aria-hidden="true">→</span></a>
      </div>
    </section>
  );
}
