import { useEffect, type RefObject } from 'react';

interface Options {
  /** Blinking pauses while this element is off screen. */
  portraitRef: RefObject<HTMLElement | null>;
  /** One eyelid image per eye. */
  lidRefs: RefObject<(HTMLElement | null)[]>;
  /** How far each lid slides to close its eye, as a fraction of its own height. */
  travel: number[];
  enabled: boolean;
}

// A natural blink is quick: the lid drops fast, rests a moment, and lifts a
// little slower. Gaps between blinks vary; now and then two come together.
const CLOSE = 75;
const HOLD = 35;
const OPEN = 120;
const DURATION = CLOSE + HOLD + OPEN;
const MIN_GAP = 2800;
const GAP_VARIANCE = 4200;
const DOUBLE_CHANCE = 0.15;
const DOUBLE_PAUSE = 140;
/**
 * On every page load the first blink comes 1s after the homepage appears, so
 * visitors notice it before they scroll; after that the usual gaps apply.
 */
const FIRST_BLINK = 1000;

/** Lid position (0 open, 1 closed) at `elapsed` ms into a blink. */
function lidAt(elapsed: number) {
  if (elapsed < CLOSE) {
    const t = elapsed / CLOSE;
    return t * t;
  }
  if (elapsed < CLOSE + HOLD) return 1;
  const t = Math.min(1, (elapsed - CLOSE - HOLD) / OPEN);
  return 1 - t * (2 - t);
}

/**
 * Both eyes blink together at irregular intervals. Each eyelid layer is the
 * skin just above the eye, ending in the upper lash line; it slides down over
 * the eye opening (clipped to it) and back. It is hidden between blinks.
 */
export function useBlink({ portraitRef, lidRefs, travel, enabled }: Options) {
  useEffect(() => {
    const portrait = portraitRef.current;
    const lids = lidRefs.current;
    if (!enabled || !portrait) return;

    let timer = 0;
    let frame = 0;
    let onScreen = true;

    const setLids = (amount: number) => {
      lids.forEach((lid, index) => {
        if (!lid) return;
        lid.style.visibility = amount > 0 ? 'visible' : '';
        lid.style.transform = amount > 0 ? `translate3d(0, ${(amount * travel[index] * 100).toFixed(3)}%, 0)` : '';
      });
    };

    const schedule = (delay = MIN_GAP + Math.random() * GAP_VARIANCE) => {
      timer = window.setTimeout(() => blink(), delay);
    };

    function blink(again = Math.random() < DOUBLE_CHANCE) {
      if (document.hidden || !onScreen) {
        schedule();
        return;
      }
      let start = 0;
      const step = (now: number) => {
        if (!start) start = now;
        const elapsed = now - start;
        if (elapsed >= DURATION) {
          setLids(0);
          frame = 0;
          if (again) timer = window.setTimeout(() => blink(false), DOUBLE_PAUSE);
          else schedule();
          return;
        }
        setLids(lidAt(elapsed));
        frame = requestAnimationFrame(step);
      };
      frame = requestAnimationFrame(step);
    }

    const observer = new IntersectionObserver(([entry]) => {
      onScreen = entry.isIntersecting;
    });
    observer.observe(portrait);
    schedule(FIRST_BLINK);

    return () => {
      window.clearTimeout(timer);
      cancelAnimationFrame(frame);
      observer.disconnect();
      setLids(0);
    };
  }, [portraitRef, lidRefs, travel, enabled]);
}
