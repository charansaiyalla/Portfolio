import { useLayoutEffect, type RefObject } from 'react';

/** Share of the hold the whole change takes; the rest is a short pause on
 *  the finished homepage before About starts to come up. */
const CHANGE_END = 0.78;
/** The shares below are of the change, not of the whole hold. */
/** Share by which the last letter has reached the corner. */
const LETTERS_END = 0.62;
/** Share of the hold each letter takes to run to the corner. */
const LETTER_RUN = 0.22;
/** The bar starts squeezing away a little after the first letters set off. */
const BAR_START = 0.15;
/** Where the letters meet: this far in from the right edge, and from the
 *  bottom edge unless the bar is thinner, as clamp(16px, 2vw, 28px) + 28px. */
const cornerInset = () => Math.min(28, Math.max(16, window.innerWidth * 0.02)) + 28;

const clamp01 = (value: number) => Math.min(1, Math.max(0, value));
const smoothstep = (from: number, to: number, value: number) => {
  const t = clamp01((value - from) / (to - from));
  return t * t * (3 - 2 * t);
};
const easeInOutCubic = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2);

/**
 * The homepage's opening scroll. The hero stays on screen through a hold
 * (an empty block after it, hero.css) before About comes up, and across it,
 * following the scrolling exactly (and backwards when scrolling up):
 *
 * - the name's letters run off one after the other, from the right-hand end
 *   (the dot first), each with a little hop, shrinking and fading as they
 *   go, into one point in the bottom-right corner;
 * - all the while the picture grows down into the bottom bar's place, the
 *   bar's black squeezing away to the bottom edge (`--morph` on the hero);
 * - then the finished homepage stays a moment longer (the last stretch of
 *   the hold) before About starts to come up.
 *
 * Screens without the bar have no hold, and nothing to do here.
 */
export function useHeroMorph(mainRef: RefObject<HTMLElement | null>, revealed: boolean): void {
  useLayoutEffect(() => {
    const main = mainRef.current;
    const hero = main?.querySelector<HTMLElement>('.hero');
    if (!main || !hero) return;
    const holdBlock = main.querySelector<HTMLElement>('.hero-hold');
    const bar = hero.querySelector<HTMLElement>('.hero-frame-bottom');
    const name = hero.querySelector<HTMLElement>('.hero-frame-bottom__name');
    const run = hero.querySelector<HTMLElement>('.hero-frame-bottom__run');
    // Right to left: the dot runs first.
    const letters = run ? ([...run.children] as HTMLElement[]).reverse() : [];
    const gap = letters.length > 1 ? (LETTERS_END - LETTER_RUN) / (letters.length - 1) : 0;

    let hold = 0;
    let barHeight = 0;
    let hop = 0;
    let routes: { x: number; y: number }[] = [];

    // From layout sizes only (offset*), which transforms never change, so
    // it holds whatever the scroll or the intro's slide-in is doing.
    const measure = () => {
      hold = holdBlock?.offsetHeight ?? 0;
      barHeight = bar && getComputedStyle(bar).display !== 'none' ? bar.offsetHeight : 0;
      if (!name || !run || !barHeight) return;
      const inset = cornerInset();
      const corner = {
        x: window.innerWidth - inset,
        // The bar's middle if the bar is thinner than the inset.
        y: window.innerHeight - Math.min(barHeight / 2, inset),
      };
      const barTop = window.innerHeight - barHeight;
      routes = letters.map((letter) => ({
        x: corner.x - (name.offsetLeft + letter.offsetLeft + letter.offsetWidth / 2),
        y: corner.y - (barTop + name.offsetTop + letter.offsetTop + letter.offsetHeight / 2),
      }));
      hop = Math.min(18, barHeight * 0.15);
    };

    let frame = 0;
    const render = () => {
      frame = 0;
      const progress = hold > 0 && barHeight > 0 ? clamp01(window.scrollY / (hold * CHANGE_END)) : 1;
      hero.style.setProperty('--morph', String(clamp01((progress - BAR_START) / (1 - BAR_START))));

      letters.forEach((letter, index) => {
        const t = clamp01((progress - index * gap) / LETTER_RUN);
        const route = routes[index];
        if (!route) return;
        const travelled = easeInOutCubic(t);
        letter.style.translate = `${route.x * travelled}px ${route.y * travelled - Math.sin(Math.PI * t) * hop}px`;
        letter.style.scale = String(1 - 0.7 * travelled);
        letter.style.opacity = String(1 - smoothstep(0.8, 1, t));
      });
    };
    const schedule = () => {
      if (!frame) frame = requestAnimationFrame(render);
    };
    const onResize = () => {
      measure();
      schedule();
    };

    measure();
    render();
    // The letters' widths change once the font has loaded.
    let live = true;
    void document.fonts.ready.then(() => live && onResize());
    window.addEventListener('scroll', schedule, { passive: true });
    window.addEventListener('resize', onResize);
    return () => {
      live = false;
      cancelAnimationFrame(frame);
      window.removeEventListener('scroll', schedule);
      window.removeEventListener('resize', onResize);
      hero.style.removeProperty('--morph');
      letters.forEach((letter) => {
        letter.style.removeProperty('translate');
        letter.style.removeProperty('scale');
        letter.style.removeProperty('opacity');
      });
    };
    // Measured again once the intro has handed over.
  }, [mainRef, revealed]);
}
