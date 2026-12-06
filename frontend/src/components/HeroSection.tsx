import { useRef, useState, useSyncExternalStore } from "react";

const MOTION_QUERY = "(prefers-reduced-motion: no-preference)";

function subscribeToMotion(onChange: () => void) {
  const query = window.matchMedia(MOTION_QUERY);
  query.addEventListener("change", onChange);
  return () => query.removeEventListener("change", onChange);
}

function allowsMotion() {
  return window.matchMedia(MOTION_QUERY).matches;
}

function HeroFilm() {
  const video = useRef<HTMLVideoElement>(null);
  const [ready, setReady] = useState(false);
  const [playing, setPlaying] = useState(false);

  function togglePlayback() {
    const film = video.current;
    if (!film) return;
    if (film.paused) {
      void film.play().catch(() => setPlaying(false));
    } else {
      film.pause();
    }
  }

  return (
    <>
      <video
        ref={video}
        className="landing-hero-media"
        aria-hidden="true"
        autoPlay
        muted
        loop
        playsInline
        preload="metadata"
        poster="/images/hero-tree-poster.jpg"
        src="/videos/midnight-blossoms.mp4"
        onCanPlay={() => setReady(true)}
        onPlay={() => setPlaying(true)}
        onPause={() => setPlaying(false)}
        onError={() => setReady(false)}
      />
      {ready && (
        <button className="landing-film-control" type="button" onClick={togglePlayback}>
          <span aria-hidden="true">{playing ? "Ⅱ" : "▶"}</span>
          {playing ? "Pause motion" : "Play motion"}
        </button>
      )}
    </>
  );
}

export function HeroSection() {
  const showFilm = useSyncExternalStore(subscribeToMotion, allowsMotion, () => false);

  return (
    <section className="landing-hero" aria-labelledby="hero-heading" data-header-theme="dark">
      <div className="landing-hero-scene">
        <img
          className="landing-hero-media"
          src="/images/hero-tree-poster.jpg"
          width={2048}
          height={768}
          alt=""
          fetchPriority="high"
        />
        {showFilm && <HeroFilm />}
      </div>

      <div className="landing-shell landing-hero-content">
        <p className="landing-kicker">The Trading Dojo</p>
        <h1 id="hero-heading">Make the call.<br />Then reveal<br className="landing-hero-break" /> the market.</h1>
        <p className="landing-hero-description">
          Practice trading decisions in a shared market replay. Commit to a plan, compare your reasoning, then see what happened next.
        </p>
        <div className="landing-actions">
          <a className="landing-button landing-button-solid" href="#product">Try a decision <span aria-hidden="true">↗</span></a>
          <a className="landing-text-link" href="#how-it-works">How it works <span aria-hidden="true">↓</span></a>
        </div>
      </div>
    </section>
  );
}
