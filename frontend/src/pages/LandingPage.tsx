import { useEffect, useRef } from "react";
import { HeroSection } from "../components/HeroSection";
import { ClosingScene } from "../components/landing/ClosingScene";
import { Creed } from "../components/landing/Creed";
import { Hindsight } from "../components/landing/Hindsight";
import { DriftingPetals } from "../components/landing/DriftingPetals";
import { GroupPractice } from "../components/landing/GroupPractice";
import { SealedLetter } from "../components/landing/SealedLetter";
import { useScrollFrame } from "../lib/useScrollFrame";
import "./landing.css";

/** Cuộn bao nhiêu phần màn hình thì sương phủ kín cảnh núi. Khớp --hero-hold trong landing.css. */
const HERO_HOLD = 0.6;

export function LandingPage() {
  const page = useRef<HTMLDivElement>(null);
  const stage = useRef<HTMLDivElement>(null);
  const mist = useRef<HTMLDivElement>(null);

  useScrollFrame(() => {
    const leave = Math.min(1, Math.max(0, window.scrollY / (window.innerHeight * HERO_HOLD))).toFixed(3);
    stage.current?.style.setProperty("--leave", leave);
    mist.current?.style.setProperty("--leave", leave);
  });

  useEffect(() => {
    if (!page.current) return;

    const observer = new IntersectionObserver((entries) => {
      for (const { isIntersecting, target } of entries) {
        if (!isIntersecting) continue;
        target.setAttribute(target.hasAttribute("data-landing-rise") ? "data-landing-rise" : "data-landing-reveal", "entered");
        observer.unobserve(target);
      }
    }, { rootMargin: "0px 0px -12% 0px" });

    page.current.querySelectorAll("[data-landing-reveal],[data-landing-rise]").forEach((element) => observer.observe(element));
    return () => observer.disconnect();
  }, []);

  return (
    <div className="landing-page" ref={page}>
      <div className="landing-hero-stage" ref={stage}>
        <HeroSection />
      </div>
      <div className="landing-journey">
        <div className="landing-mist" ref={mist} aria-hidden="true" />
        <DriftingPetals />
        <SealedLetter />
        <Hindsight />
        <Creed />
        <GroupPractice />
        <ClosingScene />
      </div>
    </div>
  );
}
