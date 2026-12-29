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
/** The assistant button pops up between these shares, after the collision. */
const POP_START = 0.6;
const POP_END = 0.82;

const clamp01 = (value: number) => Math.min(1, Math.max(0, value));
const smoothstep = (from: number, to: number, value: number) => {
  const t = clamp01((value - from) / (to - from));
  return t * t * (3 - 2 * t);
};
const easeInOutCubic = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2);
/** Overshoots a little before settling: the pop. */
const easeOutBack = (t: number) => 1 + 2.4 * (t - 1) ** 3 + 1.4 * (t - 1) ** 2;

/**
 * The homepage's opening scroll. The hero stays on screen through a hold
 * (an empty block after it, hero.css) before About comes up, and across it,
 * following the scrolling exactly (and backwards when scrolling up):
 *
 * - the name's letters run off one after the other, from the right-hand end
 *   (the dot first), each with a little hop, shrinking as they go, into one
 *   point in the bottom-right corner, where they collide;
 * - the assistant button then pops up there, with a ring bursting out
 *   (`--appear`, `--pop` and `--ring` on the button);
 * - all the while the picture grows down into the bottom bar's place, the
 *   bar's black squeezing away to the bottom edge (`--morph` on the hero);
 * - then the finished homepage stays a moment longer (the last stretch of
 *   the hold) before About starts to come up.
 *
 * Screens without the bar have no hold: the button is simply there, once
 * the intro is over.
 */
export function useHeroMorph(
  mainRef: RefObject<HTMLElement | null>,
  buttonRef: RefObject<HTMLElement | null>,
  revealed: boolean,
): void {
  useLayoutEffect(() => {
    const main = mainRef.current;
    const button = buttonRef.current;
    const hero = main?.querySelector<HTMLElement>('.hero');
    if (!main || !button || !hero) return;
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
      const style = getComputedStyle(button);
      const size = button.offsetWidth;
      const corner = {
        x: window.innerWidth - (parseFloat(style.right) || 0) - size / 2,
        // The button's centre, or the bar's middle if the bar is thinner.
        y: window.innerHeight - Math.min(barHeight / 2, (parseFloat(style.bottom) || 0) + size / 2),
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

      const pop = revealed ? clamp01((progress - POP_START) / (POP_END - POP_START)) : 0;
      button.style.setProperty('--appear', String(smoothstep(0, 0.35, pop)));
      button.style.setProperty('--pop', String(pop > 0 ? 0.2 + 0.8 * easeOutBack(pop) : 0.2));
      button.style.setProperty('--ring', String(pop));
      button.toggleAttribute('data-hidden', pop <= 0);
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
  }, [mainRef, buttonRef, revealed]);
}
