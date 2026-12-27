import { useMediaQuery } from './useMediaQuery';

/** Live value of the user's `prefers-reduced-motion` setting. */
export function usePrefersReducedMotion(): boolean {
  return useMediaQuery('(prefers-reduced-motion: reduce)');
}
