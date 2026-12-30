import { useEffect, useRef, useState, type PointerEvent as ReactPointerEvent } from 'react';
import cardBack from '../../assets/contact/lanyard-card-back.png';
import cardFront from '../../assets/contact/lanyard-card-front.png';
import Lanyard from './Lanyard';

/**
 * The turn-around, timed from when the card has really come to rest (the
 * drop-in runs slower on slow devices): the card counts as resting once it
 * has stayed over its resting point for REST_FOR; it turns to show its back
 * about 2s after it stopped, the turn takes under a second, then the back
 * stays in view for about 2.5s before the card turns to the front again.
 */
const PROBE_EVERY = 200;
const REST_FOR = 1000;
const SHOW_BACK_AFTER_REST = 1200;
const SHOW_FRONT_AFTER = 3300;
const RETRY_AFTER = 400;
const MAX_TRIES = 25;
/** Points on the hanging card, middle first: across from where the band
 *  hangs (27% across on wide screens, the middle on narrow ones), as shares
 *  of the stage's width, and down, as shares of the card's frame (frameOf). */
const CARD_POINTS = [
  [0, 0.56],
  [0, 0.48],
  [0, 0.64],
  [-0.06, 0.56],
  [0.06, 0.56],
];
const BAND_AT = { wide: 0.27, narrow: 0.5 } as const;

/** Wide: the whole Contact section, beside the form. Narrow (phones): the
 *  card hangs in a block of its own above the form, but the stage reaches a
 *  screen's height down behind the text, so the card can be pulled down
 *  behind it;
 *  it is played with by a double-tap and hold so that other touches scroll
 *  the page. */
export type StageLayout = keyof typeof BAND_AT;

/** The turn-around plays once per visit, not every time the section remounts. */
let turnShown = false;

/** Narrow screens: the hint goes once the card has been grabbed this often. */
const HIDE_HINT_AFTER = { wide: 1, narrow: 2 } as const;

function canvasIn(stage: HTMLElement) {
  return stage.querySelector<HTMLCanvasElement>('.lanyard-canvas');
}

/** Height of the part of the stage the card is framed in: the stage's
 *  wrapper (on wide screens that is the whole stage). */
function frameOf(stage: HTMLElement, rect: DOMRect) {
  return stage.parentElement?.clientHeight || rect.height;
}

/**
 * Whether the card is over its resting point right now. The Lanyard shows a
 * "grab" cursor when a mouse moves over the card, so a synthetic move there
 * answers it; the cursor is put back straight away.
 */
function cardAtRest(stage: HTMLElement, band: number) {
  const canvas = canvasIn(stage);
  if (!canvas) return false;
  const rect = canvas.getBoundingClientRect();
  const [x, y] = CARD_POINTS[0];
  const clientY = rect.top + frameOf(stage, rect) * y;
  if (clientY < 0 || clientY > window.innerHeight) return false;
  const previous = canvas.style.cursor;
  canvas.dispatchEvent(
    new PointerEvent('pointermove', { clientX: rect.left + rect.width * (band + x), clientY, pointerId: 1, pointerType: 'mouse' }),
  );
  const over = canvas.style.cursor === 'grab';
  canvas.style.cursor = previous;
  return over;
}

/**
 * Flips the card the way a visitor's click does: a short press and release
 * on it. The Lanyard flips on exactly that, so it stays unchanged. A press
 * that lands on the card turns its cursor to "grabbing"; that is how a miss
 * (the card has swung away from the point) is told apart, and the next point
 * is tried. Pointer capture is skipped for these presses (there is no real
 * pointer to capture), and the events do not bubble, so they never count as
 * the visitor's own first touch. Returns whether the card flipped.
 */
function clickCard(stage: HTMLElement, band: number) {
  const canvas = canvasIn(stage);
  if (!canvas) return false;
  const rect = canvas.getBoundingClientRect();
  canvas.setPointerCapture = () => {};
  canvas.releasePointerCapture = () => {};
  try {
    for (const [x, y] of CARD_POINTS) {
      const clientX = rect.left + rect.width * (band + x);
      const clientY = rect.top + frameOf(stage, rect) * y;
      if (clientY < 0 || clientY > window.innerHeight) continue;
      const init = { clientX, clientY, button: 0, buttons: 1, pointerId: 1, pointerType: 'mouse', isPrimary: true };
      canvas.dispatchEvent(new PointerEvent('pointerdown', init));
      const hit = canvas.style.cursor === 'grabbing';
      canvas.dispatchEvent(new PointerEvent('pointerup', { ...init, buttons: 0 }));
      if (hit) return true;
    }
    return false;
  } finally {
    delete (canvas as Partial<HTMLCanvasElement>).setPointerCapture;
    delete (canvas as Partial<HTMLCanvasElement>).releasePointerCapture;
  }
}

interface LanyardStageProps {
  layout: StageLayout;
  /** False while it is set up ahead of time, out of view above: it drops
   *  in once this turns true. */
  play: boolean;
}

/**
 * The 3D ID card on its lanyard (React Bits Lanyard, with a double-tap grab
 * added for touch). On wide screens it fills the whole Contact section
 * behind the form, so a thrown card is never cut off; on narrow ones it
 * hangs in a block of its own above the form, and can be pulled down behind
 * the text. Loaded on its own, with
 * three.js, only without reduced motion and with WebGL (ContactSection
 * decides). Once it has dropped in, it turns around once to show its back,
 * then turns to the front again, unless the visitor has already played with
 * it. The hint under the card goes away once they have (on narrow screens,
 * once they have grabbed it twice).
 */
export default function LanyardStage({ layout, play }: LanyardStageProps) {
  const band = BAND_AT[layout];
  const narrow = layout === 'narrow';
  const stageRef = useRef<HTMLDivElement>(null);
  const [grabs, setGrabs] = useState(0);
  const touchedRef = useRef(false);
  // Narrow: the card is framed in the stage's wrapper, the top of the stage.
  const [frameHeight, setFrameHeight] = useState<number>();

  useEffect(() => {
    const wrap = stageRef.current?.parentElement;
    if (!narrow || !wrap) return;
    const measure = () => setFrameHeight(wrap.clientHeight);
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(wrap);
    return () => observer.disconnect();
  }, [narrow]);

  useEffect(() => {
    if (turnShown || !play) return;
    const timers: number[] = [];
    const later = (ms: number, step: () => void) => timers.push(window.setTimeout(step, ms));
    // Missed (still swinging, or scrolled off screen): try again shortly.
    // Turning back to the front keeps trying until it lands, so the card is
    // never left on its back.
    const showBack = (tries = 0) => {
      const stage = stageRef.current;
      if (!stage || touchedRef.current || turnShown) return;
      if (!clickCard(stage, band)) {
        if (tries < MAX_TRIES) later(RETRY_AFTER, () => showBack(tries + 1));
        return;
      }
      turnShown = true;
      later(SHOW_FRONT_AFTER, showFront);
    };
    const showFront = () => {
      const stage = stageRef.current;
      if (!stage || touchedRef.current) return;
      if (!clickCard(stage, band)) later(RETRY_AFTER, showFront);
    };
    // Wait for the drop-in to come to rest (or the visitor to scroll back).
    let resting = 0;
    const waitForRest = () => {
      const stage = stageRef.current;
      if (!stage || touchedRef.current) return;
      resting = cardAtRest(stage, band) ? resting + PROBE_EVERY : 0;
      if (resting >= REST_FOR) later(SHOW_BACK_AFTER_REST, showBack);
      else later(PROBE_EVERY, waitForRest);
    };
    later(PROBE_EVERY, waitForRest);
    return () => timers.forEach((timer) => window.clearTimeout(timer));
  }, [band, play]);

  // A press on the stage counts, except a touch on a narrow one that only
  // scrolls the page: there, only a touch that grabbed the card (the
  // Lanyard sets its "grabbing" cursor, before this handler runs) counts.
  const touch = (event: ReactPointerEvent<HTMLDivElement>) => {
    if (narrow && event.pointerType === 'touch' && canvasIn(event.currentTarget)?.style.cursor !== 'grabbing') return;
    touchedRef.current = true;
    setGrabs((count) => count + 1);
  };

  return (
    <div ref={stageRef} className={`contact__stage contact__stage--${layout}`} onPointerDown={touch}>
      <Lanyard
        frontImage={cardFront}
        backImage={cardBack}
        cardColor="#0d0a09"
        strapColor="#ff4b0b"
        anchor={narrow ? 'center' : 'left'}
        touchGrab={narrow ? 'double-tap' : 'tap'}
        size={0.6}
        strapLength={0.4}
        gravity={1}
        damping={0.45}
        elasticity={0.55}
        breeze={0.35}
        finish="glossy"
        metal="silver"
        interactive
        intro
        play={play}
        frameHeight={narrow ? frameHeight : undefined}
      />
      <p
        className="contact__hint"
        data-waiting={!play || undefined}
        data-hidden={grabs >= HIDE_HINT_AFTER[layout] || undefined}
        aria-hidden="true"
      >
        <span className="contact__hint-pointer">Drag it or click to flip</span>
        <span className="contact__hint-touch">{narrow ? 'Double-tap and hold to drag' : 'Drag it or tap to flip'}</span>
      </p>
    </div>
  );
}
