import { useCallback, useEffect, useState } from 'react';
import { usePrefersReducedMotion } from './usePrefersReducedMotion';

/**
 * loading → breaking → revealing → done
 *
 *   loading    the bar fills (LOAD_DURATION), then the loader reports back
 *   breaking   the bar shatters and its pieces fly into the hero name;
 *              the particle effect reports when every piece has landed
 *   revealing  the real name replaces the landed pieces; the rest appears
 *   done       the intro is removed
 *
 * With reduced motion there is no shatter: the loader is shorter and the
 * intro simply fades.
 */
export type IntroPhase = 'loading' | 'breaking' | 'revealing' | 'done';

// The whole intro stays under 3s: bar 1.3s, pieces fly and fuse into the
// name ≈1.16s (Shatter.tsx), then the invisible intro unmounts 0.25s later.
export const LOAD_DURATION = 1300;
export const LOAD_DURATION_REDUCED = 700;
/** How long the intro (now invisible) stays mounted after the hand-off. */
export const REVEAL_DURATION = 250;

export function useIntroAnimation() {
  const reducedMotion = usePrefersReducedMotion();
  const [phase, setPhase] = useState<IntroPhase>('loading');

  const completeLoading = useCallback(() => {
    setPhase((current) => (current === 'loading' ? (reducedMotion ? 'revealing' : 'breaking') : current));
  }, [reducedMotion]);

  const completeBreaking = useCallback(() => {
    setPhase((current) => (current === 'breaking' ? 'revealing' : current));
  }, []);

  useEffect(() => {
    if (phase !== 'revealing') return;
    const timer = window.setTimeout(() => setPhase('done'), REVEAL_DURATION);
    return () => window.clearTimeout(timer);
  }, [phase]);

  return {
    phase,
    reducedMotion,
    loadDuration: reducedMotion ? LOAD_DURATION_REDUCED : LOAD_DURATION,
    completeLoading,
    completeBreaking,
  };
}
