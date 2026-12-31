export function HeroSection() {
  return (
    <section className="landing-hero" aria-labelledby="hero-heading">
      <div className="landing-shell landing-hero-content">
        <div className="landing-hero-copy">
          <p className="landing-kicker">A shared market replay</p>
          <h1 id="hero-heading">Make the call.<br />Then reveal the market.</h1>
          <p className="landing-hero-description">
            Practice trading decisions with your group. Read the same market, commit to a plan, then review what happened together.
          </p>
          <div className="landing-actions">
            <a className="tf-button landing-button" href="#product">Try a decision <span aria-hidden="true">↗</span></a>
            <a className="landing-text-link" href="#how-it-works">How it works <span aria-hidden="true">↓</span></a>
          </div>
        </div>

        <div className="landing-hero-preview" aria-label="Illustration of a shared market replay">
          <div className="landing-preview-topline">
            <span>NAS100 · 1H</span><span className="landing-live-indicator">Replay paused</span>
          </div>
          <div className="landing-chart" aria-hidden="true">
            <div className="landing-chart-grid" />
            <svg viewBox="0 0 720 280" preserveAspectRatio="none">
              <path className="landing-chart-area" d="M0 226 C45 205 65 208 95 188 S145 172 178 195 S230 188 264 154 S312 168 344 136 S390 118 420 144 S468 152 500 116 S548 101 574 122 S628 76 655 90 S687 68 720 52 V280 H0Z" />
              <path className="landing-chart-line" d="M0 226 C45 205 65 208 95 188 S145 172 178 195 S230 188 264 154 S312 168 344 136 S390 118 420 144 S468 152 500 116 S548 101 574 122 S628 76 655 90 S687 68 720 52" />
              <path className="landing-chart-marker" d="M0 136 H720" />
              {[{ x: 96, y: 188 }, { x: 178, y: 195 }, { x: 264, y: 154 }, { x: 344, y: 136 }, { x: 420, y: 144 }, { x: 500, y: 116 }, { x: 574, y: 122 }, { x: 655, y: 90 }].map(point => <circle key={point.x} cx={point.x} cy={point.y} r="4" />)}
            </svg>
            <span className="landing-chart-price">18,642.5</span>
          </div>
          <div className="landing-preview-footer"><span>Shared with your room</span><span>Next candle hidden</span></div>
        </div>
      </div>
    </section>
  );
}
