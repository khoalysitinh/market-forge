import { useState, type FormEvent } from "react";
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
    <section id="how-it-works" aria-labelledby="practice-heading" className="landing-section landing-practice" data-header-theme="dark">
      <div className="landing-shell">
        <div className="landing-practice-grid">
          <div className="landing-practice-content">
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

          <div className="landing-candle-stage" data-step={step.number} aria-hidden="true">
            <div className="landing-candle-halo" />
            <img
              className="landing-candle-art landing-art-reveal"
              src="/images/botanical-candles.webp"
              width={1056}
              height={1056}
              alt=""
              loading="lazy"
              decoding="async"
            />
          </div>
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
    <section id="product" aria-labelledby="decision-heading" className="landing-section landing-decision" data-header-theme="dark">
      <img
        className="landing-branch-art landing-art-reveal"
        src="/images/decision-branches.webp"
        alt=""
        width={1672}
        height={941}
        loading="lazy"
        decoding="async"
      />
      <div className="landing-shell landing-decision-content">
        <p className="landing-kicker">Inside the Trading Dojo</p>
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
          <button className="landing-button landing-button-solid" type="submit">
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
    <section id="community" aria-labelledby="community-heading" className="landing-section landing-community" data-header-theme="dark">
      <div className="landing-stream" aria-hidden="true">
        <img
          className="landing-art-reveal"
          src="/images/liquidity-stream.webp"
          width={2061}
          height={763}
          alt=""
          loading="lazy"
          decoding="async"
        />
      </div>
      <div id="about" className="landing-shell landing-community-content">
        <p className="landing-kicker">Group practice</p>
        <h2 id="community-heading" className="landing-heading">One replay.<br />Different perspectives.</h2>
        <p>Share a market and a clock. Record your decisions independently, then compare how each person read the same setup.</p>
        <div className="landing-actions">
          <a className="landing-button landing-button-solid" href="#/signup">Get started <span aria-hidden="true">↗</span></a>
          <a className="landing-text-link" href="/community/docs">Read the Dojo guide <span aria-hidden="true">↗</span></a>
        </div>
      </div>
    </section>
  );
}

export function LandingPage() {
  return (
    <div className="landing-page">
      <HeroSection />
      <PracticeLoop />
      <DecisionDemo />
      <GroupPractice />
    </div>
  );
}
