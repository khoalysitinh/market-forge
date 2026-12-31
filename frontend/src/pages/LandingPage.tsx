import { useEffect, useRef, useState, type FormEvent } from "react";
import { HeroSection } from "../components/HeroSection";
import "./landing.css";

const PRACTICE_STEPS = [
  {
    number: "01",
    title: "Observe",
    heading: "Read the same market.",
    description: "Everyone in the room sees the same candles. The replay clock holds the market at one point so you can study the setup together.",
  },
  {
    number: "02",
    title: "Commit",
    heading: "Make a decision you can explain.",
    description: "Pick LONG, SHORT, or WAIT and write down your reasoning. Your plan stays sealed until the round locks.",
  },
  {
    number: "03",
    title: "Review",
    heading: "Compare the reasoning.",
    description: "Read and review the group’s plans after they lock, while the next part of the market is still hidden.",
  },
  {
    number: "04",
    title: "Reveal",
    heading: "See what happened next.",
    description: "Reveal the next part of the replay together. Look back at what you knew when you made the call.",
  },
] as const;

const DECISIONS = [
  { key: "long", label: "LONG", symbol: "↗", question: "What would tell you the breakout has failed?" },
  { key: "short", label: "SHORT", symbol: "↘", question: "What evidence would support a reversal here?" },
  { key: "wait", label: "WAIT", symbol: "→", question: "What would you need to see before making a call?" },
] as const;

type Decision = (typeof DECISIONS)[number];

function PracticeLoop() {
  const [step, setStep] = useState<(typeof PRACTICE_STEPS)[number]>(PRACTICE_STEPS[0]);

  return (
    <section id="how-it-works" aria-labelledby="practice-heading" className="landing-section landing-practice">
      <div className="landing-shell">
        <div className="landing-practice-grid">
          <div className="landing-practice-content" data-landing-reveal>
            <p className="landing-kicker">How it works</p>
            <h2 id="practice-heading" className="landing-heading">
              Four steps.<br />One shared market.
            </h2>

            <ol className="landing-steps" aria-label="Practice stages">
              {PRACTICE_STEPS.map((item) => (
                <li key={item.number}>
                  <button
                    type="button"
                    aria-pressed={item === step}
                    aria-controls="practice-stage"
                    onClick={() => setStep(item)}
                  >
                    <span aria-hidden="true">{item.number}</span>
                    {item.title}
                  </button>
                </li>
              ))}
            </ol>

            <div id="practice-stage" className="landing-step-detail" aria-live="polite">
              <div key={step.number} className="landing-detail-enter">
                <h3>{step.heading}</h3>
                <p>{step.description}</p>
              </div>
            </div>

            <a className="landing-text-link" href="#product">Try a practice decision <span aria-hidden="true">↓</span></a>
          </div>

          <div className="landing-replay-card" aria-label="Shared replay state"><div><span className="landing-replay-dot"></span><strong>Round 04</strong><span>Decision open</span></div><div><span>Your room</span><strong>6 traders</strong><span>3 decisions sealed</span></div><div><span>Replay</span><strong>NAS100</strong><span>1 hour · paused</span></div></div>
        </div>
      </div>
    </section>
  );
}

function DecisionDemo() {
  const [choice, setChoice] = useState<Decision | null>(null);
  const [review, setReview] = useState<Decision | null>(null);

  function showPrompt(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setReview(choice);
  }

  return (
    <section id="product" aria-labelledby="decision-heading" className="landing-section landing-decision">
      <div className="landing-shell landing-decision-content" data-landing-reveal>
        <p className="landing-kicker">Inside TraFyn</p>
        <h2 id="decision-heading" className="landing-heading">What would<br />you do next?</h2>

        <form className="landing-demo" onSubmit={showPrompt}>
          <p className="landing-demo-label">Synthetic market data — not real NAS100</p>
          <p className="landing-demo-scenario" id="demo-scenario">
            A candle closes above the range. The next candle is still hidden.
          </p>
          <fieldset aria-describedby="demo-scenario">
            <legend>Choose a practice decision</legend>
            <div className="landing-decisions">
              {DECISIONS.map((decision) => (
                <label key={decision.key} data-choice={decision.key} className="landing-choice">
                  <input
                    type="radio"
                    name="practice-decision"
                    value={decision.key}
                    checked={choice === decision}
                    onChange={() => {
                      setChoice(decision);
                      setReview(null);
                    }}
                    required
                  />
                  <span><span aria-hidden="true">{decision.symbol}</span> {decision.label}</span>
                </label>
              ))}
            </div>
          </fieldset>
          <button className="tf-button landing-button" type="submit">
            Show review prompt <span aria-hidden="true">↗</span>
          </button>
          <div className="landing-review" aria-live="polite" aria-atomic="true">
            {review && <p key={review.key} className="landing-detail-enter">{review.question}</p>}
          </div>
        </form>
      </div>
    </section>
  );
}

function GroupPractice() {
  return (
    <section id="community" aria-labelledby="community-heading" className="landing-section landing-community">
      <div id="about" className="landing-shell landing-community-content" data-landing-reveal>
        <p className="landing-kicker">Group practice</p>
        <h2 id="community-heading" className="landing-heading">One replay.<br />Different perspectives.</h2>
        <p>Share a market and a clock. Record your decisions independently, then compare how each person read the same setup.</p>
        <div className="landing-actions">
          <a className="tf-button landing-button" href="#/signup">Get started <span aria-hidden="true">↗</span></a>
          <a className="landing-text-link" href="/community/docs">Read the TraFyn guide <span aria-hidden="true">↗</span></a>
        </div>
      </div>
    </section>
  );
}

export function LandingPage() {
  const page = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!page.current || !window.IntersectionObserver) return;

    const observer = new IntersectionObserver((entries) => {
      for (const { isIntersecting, target } of entries) {
        if (!isIntersecting) continue;
        target.setAttribute("data-landing-reveal", "entered");
        observer.unobserve(target);
      }
    }, { rootMargin: "0px 0px -10% 0px" });

    page.current.querySelectorAll("[data-landing-reveal]").forEach((element) => observer.observe(element));
    return () => observer.disconnect();
  }, []);

  return (
    <div className="landing-page" ref={page}>
      <HeroSection />
      <PracticeLoop />
      <DecisionDemo />
      <GroupPractice />
    </div>
  );
}

