import { useScrollTime } from '../../lib/useScrollTime';
import { HeroWaveBackground } from '../HeroWaveBackground';

/** Xanh của hồ, ánh bình minh, san hô của dấu sáp: ba màu đã đi suốt trang. */
const WAVE_COLORS = ['#4FB3B8', '#FFD9B0', '#FF7F8E'] as const;

export function ClosingScene() {
  const scene = useScrollTime<HTMLDivElement>();

  return (
    <div ref={scene} className="landing-shell landing-closing">
      <div>
        <HeroWaveBackground colors={WAVE_COLORS} trail="rgba(0, 0, 0, 0.3)" />
        <p className="landing-heading" data-landing-reveal>
          <span><span>Bring a friend.</span></span> <span><span>Open a room.</span></span>
        </p>
        <a className="tf-button landing-button" href="#/signup">Get started <span aria-hidden="true">→</span></a>
      </div>
    </div>
  );
}
