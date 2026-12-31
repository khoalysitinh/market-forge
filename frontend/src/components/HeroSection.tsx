import { HeroMountainBackground } from './HeroMountainBackground';

export function HeroSection() {
  return (
    <section className="landing-hero" aria-labelledby="hero-heading">
      <HeroMountainBackground />
      <div className="landing-shell landing-hero-content">
        <div className="landing-hero-copy">
          <h1 id="hero-heading">Look beyond<br />one candle.</h1>
          <p className="landing-hero-description">
            Practice trading decisions with your group. Read the same market, commit to a plan, then review what happened together.
          </p>
          <div className="landing-actions">
            <a className="tf-button landing-button" href="#product">See why it matters <span aria-hidden="true">→</span></a>
            <a className="landing-text-link" href="#how-it-works">How it works <span aria-hidden="true">↓</span></a>
          </div>
        </div>
      </div>
    </section>
  );
}
