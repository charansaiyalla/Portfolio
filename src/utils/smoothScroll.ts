/**
 * Smooth, eased scrolling for in-page jumps (navbar links, the logo, clicks
 * on the scroll gauge). The browser's own `behavior: 'smooth'` has a fixed,
 * browser-chosen speed that snaps across long distances and skips the
 * animation in older Safari; this one glides at the same gentle pace
 * everywhere, taking a little longer the further it goes.
 *
 * Any scroll of the visitor's own (wheel, touch, keys, a press) stops it at
 * once, so it never fights them. With reduced motion on, it jumps instantly.
 */

const MIN_MS = 500;
const MAX_MS = 1200;
const MS_PER_PX = 0.22;

const easeInOutCubic = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2);

const maxScroll = () => document.documentElement.scrollHeight - window.innerHeight;

const prefersReducedMotion = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;

const INTERRUPTS = ['wheel', 'touchstart', 'keydown', 'pointerdown'] as const;

let cancelCurrent: (() => void) | null = null;

/** Glides the page to `top` (px from the top of the document). */
export function smoothScrollTo(top: number): void {
  cancelCurrent?.();

  const start = window.scrollY;
  const target = Math.min(Math.max(0, top), Math.max(0, maxScroll()));
  const distance = target - start;
  if (Math.abs(distance) < 1) return;

  if (prefersReducedMotion()) {
    window.scrollTo({ top: target, behavior: 'instant' });
    return;
  }

  const duration = Math.min(MAX_MS, MIN_MS + Math.abs(distance) * MS_PER_PX);
  let startTime: number | null = null;
  let frame = 0;

  const stop = () => {
    cancelAnimationFrame(frame);
    INTERRUPTS.forEach((type) => window.removeEventListener(type, stop));
    if (cancelCurrent === stop) cancelCurrent = null;
  };

  const step = (now: number) => {
    startTime ??= now;
    const progress = Math.min(1, (now - startTime) / duration);
    // 'instant' each frame: html has scroll-behavior: smooth (index.css),
    // which would otherwise animate every small step on its own.
    window.scrollTo({ top: start + distance * easeInOutCubic(progress), behavior: 'instant' });
    if (progress < 1) frame = requestAnimationFrame(step);
    else stop();
  };

  INTERRUPTS.forEach((type) => window.addEventListener(type, stop, { passive: true }));
  cancelCurrent = stop;
  frame = requestAnimationFrame(step);
}

/**
 * Glides to an element, stopping below the fixed navbar (its height is
 * the page's `scroll-padding-top`, navbar.css).
 */
export function smoothScrollToElement(element: Element): void {
  const padding = parseFloat(getComputedStyle(document.documentElement).scrollPaddingTop) || 0;
  smoothScrollTo(element.getBoundingClientRect().top + window.scrollY - padding);
}
