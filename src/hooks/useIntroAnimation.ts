import { useCallback, useEffect, useState } from 'react';
import { usePrefersReducedMotion } from './usePrefersReducedMotion';

/**
 * loading → revealing → done
 *
 *   loading    "Portfolio is being cooked" while the line fills and the
 *              counter runs to 100% (LOAD_DURATION), then the intro
 *              reports back
 *   revealing  the intro splits open (REVEAL_DURATION): its top half lifts
 *              away and its bottom half settles into the homepage's name bar,
 *              the loading text turning into the name on the way, while the
 *              navbar slides in (with reduced motion it just fades)
 *   done       the intro is removed, the homepage's own bars in its place
 *
 * The loading part plays once per browser session (tab). On a reload in the
 * same session the intro opens already loaded and goes straight to the split
 * (`skipLoading`); a new tab or a new browser session plays it in full.
 *
 * Only a visit that starts on the homepage plays it: when the site is opened
 * on another page (a blog), the homepage shows at once when reached
 * (`skip`).
 *
 * The homepage always opens at the top, with its cinema frame whole: the
 * browser's scroll restoration (on reload) is turned off, scrolling is locked
 * while the intro covers the page, and the page is put back at the top as the
 * intro hands over.
 */
export type IntroPhase = 'loading' | 'revealing' | 'done';

/** The line filling from 0 to 100%. */
const LOAD_DURATION = 1300;
const LOAD_DURATION_REDUCED = 700;
/** The split once loading completes (intro.css: 1s, plus a beat for the
 *  homepage's name bar, sliding in underneath, to finish settling). */
const REVEAL_DURATION = 1100;
/** With reduced motion the intro just fades (intro.css). */
const REVEAL_DURATION_REDUCED = 350;

/** Set once the loading has played in this session. */
const SEEN_KEY = 'portfolio-intro-seen';

function loadingSeen() {
  try {
    return sessionStorage.getItem(SEEN_KEY) === '1';
  } catch {
    return false;
  }
}

function markLoadingSeen() {
  try {
    sessionStorage.setItem(SEEN_KEY, '1');
  } catch {
    // Storage blocked: the intro simply plays in full next time.
  }
}

export function useIntroAnimation(skip = false) {
  const reducedMotion = usePrefersReducedMotion();
  const [phase, setPhase] = useState<IntroPhase>(skip ? 'done' : 'loading');
  const [skipLoading] = useState(loadingSeen);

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
    markLoadingSeen();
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
    skipLoading,
    completeLoading,
  };
}
