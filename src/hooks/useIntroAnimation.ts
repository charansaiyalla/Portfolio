import { useCallback, useEffect, useState } from 'react';
import { usePrefersReducedMotion } from './usePrefersReducedMotion';

/**
 * loading → revealing → done
 *
 *   loading    the name writes itself in as the line fills, in step
 *              (LOAD_DURATION); the accent dot lands, then the intro reports
 *              back
 *   revealing  the intro splits open (REVEAL_DURATION): its top half lifts
 *              away and its bottom half settles into the homepage's name bar
 *              while the navbar slides in (with reduced motion it just fades)
 *   done       the intro is removed, the homepage's own bars in its place
 *
 * The homepage always opens at the top, with its cinema frame whole: the
 * browser's scroll restoration (on reload) is turned off, scrolling is locked
 * while the intro covers the page, and the page is put back at the top as the
 * intro hands over.
 */
export type IntroPhase = 'loading' | 'revealing' | 'done';

/** From the name's first letter rising to its last one landing. */
const LOAD_DURATION = 1300;
const LOAD_DURATION_REDUCED = 700;
/** The split once loading completes (intro.css: 1s, plus a beat for the
 *  homepage's name bar, sliding in underneath, to finish settling). */
const REVEAL_DURATION = 1100;
/** With reduced motion the intro just fades (intro.css). */
const REVEAL_DURATION_REDUCED = 350;

export function useIntroAnimation() {
  const reducedMotion = usePrefersReducedMotion();
  const [phase, setPhase] = useState<IntroPhase>('loading');

  useEffect(() => {
    if ('scrollRestoration' in history) history.scrollRestoration = 'manual';
  }, []);

  useEffect(() => {
    if (phase === 'done') return;
    const root = document.documentElement;
    const { overflow } = root.style;
    root.style.overflow = 'hidden';
    window.scrollTo({ top: 0, behavior: 'instant' });
    return () => {
      root.style.overflow = overflow;
    };
  }, [phase]);

  const completeLoading = useCallback(() => {
    setPhase((current) => (current === 'loading' ? 'revealing' : current));
  }, []);

  useEffect(() => {
    if (phase !== 'revealing') return;
    const timer = window.setTimeout(() => setPhase('done'), reducedMotion ? REVEAL_DURATION_REDUCED : REVEAL_DURATION);
    return () => window.clearTimeout(timer);
  }, [phase, reducedMotion]);

  return {
    phase,
    loadDuration: reducedMotion ? LOAD_DURATION_REDUCED : LOAD_DURATION,
    completeLoading,
  };
}
