import { useEffect, useRef } from 'react';
import type { HeroMountainScene } from '../lib/heroMountainScene';
import { useTheme } from './ThemeToggle';

/** Nền núi của hero: giao diện tối là đêm, giao diện sáng là bình minh. */
export function HeroMountainBackground() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const sceneRef = useRef<HeroMountainScene | null>(null);
  const isDawn = useTheme() === 'light';
  const isDawnRef = useRef(isDawn);

  useEffect(() => {
    isDawnRef.current = isDawn;
    sceneRef.current?.setDawn(isDawn);
  }, [isDawn]);

  useEffect(() => {
    const canvas = canvasRef.current;
    const hero = canvas?.parentElement;
    const title = hero?.querySelector<HTMLElement>('h1');
    const description = hero?.querySelector<HTMLElement>('.landing-hero-description');
    const actions = hero?.querySelector<HTMLElement>('.landing-actions');
    if (!canvas || !title || !description || !actions) return;

    let isActive = true;
    // Tải riêng để chữ và nút của hero hiện trước phần cảnh.
    import('../lib/heroMountainScene')
      .then(({ createHeroMountainScene }) => {
        if (isActive) sceneRef.current = createHeroMountainScene(canvas, { title, description, actions }, isDawnRef.current);
      })
      .catch((error: unknown) => console.error('Hero mountain background failed to load', error));

    return () => {
      isActive = false;
      sceneRef.current?.destroy();
      sceneRef.current = null;
    };
  }, []);

  return <canvas ref={canvasRef} aria-hidden="true" className="landing-hero-scene" />;
}
