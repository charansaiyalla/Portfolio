import { useEffect, useRef, useState } from 'react';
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
/** Points on the hanging card, as shares of the stage (band at 27% across), middle first. */
const CARD_POINTS = [
  [0.27, 0.56],
  [0.27, 0.48],
  [0.27, 0.64],
  [0.21, 0.56],
  [0.33, 0.56],
];

/** The turn-around plays once per visit, not every time the section remounts. */
let turnShown = false;

function canvasIn(stage: HTMLElement) {
  return stage.querySelector<HTMLCanvasElement>('.lanyard-canvas');
}

/**
 * Whether the card is over its resting point right now. The Lanyard shows a
 * "grab" cursor when a mouse moves over the card, so a synthetic move there
 * answers it; the cursor is put back straight away.
 */
function cardAtRest(stage: HTMLElement) {
  const canvas = canvasIn(stage);
  if (!canvas) return false;
  const rect = canvas.getBoundingClientRect();
  const [x, y] = CARD_POINTS[0];
  const clientY = rect.top + rect.height * y;
  if (clientY < 0 || clientY > window.innerHeight) return false;
  const previous = canvas.style.cursor;
  canvas.dispatchEvent(
    new PointerEvent('pointermove', { clientX: rect.left + rect.width * x, clientY, pointerId: 1, pointerType: 'mouse' }),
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
function clickCard(stage: HTMLElement) {
  const canvas = canvasIn(stage);
  if (!canvas) return false;
  const rect = canvas.getBoundingClientRect();
  canvas.setPointerCapture = () => {};
  canvas.releasePointerCapture = () => {};
  try {
    for (const [x, y] of CARD_POINTS) {
      const clientX = rect.left + rect.width * x;
      const clientY = rect.top + rect.height * y;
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

/**
 * The 3D ID card on its lanyard (React Bits Lanyard, unchanged), filling the
 * whole Contact section behind the form so a thrown card is never cut off.
 * Loaded on its own, with three.js, only on wide screens without reduced
 * motion (ContactSection decides). Once it has dropped in, it turns around
 * once to show its back, then turns to the front again, unless the visitor
 * has already touched it. The hint under the card goes away after the first
 * touch of the card area.
 */
export default function LanyardStage() {
  const stageRef = useRef<HTMLDivElement>(null);
  const [touched, setTouched] = useState(false);
  const touchedRef = useRef(false);

  useEffect(() => {
    if (turnShown) return;
    const timers: number[] = [];
    const later = (ms: number, step: () => void) => timers.push(window.setTimeout(step, ms));
    // Missed (still swinging, or scrolled off screen): try again shortly.
    // Turning back to the front keeps trying until it lands, so the card is
    // never left on its back.
    const showBack = (tries = 0) => {
      const stage = stageRef.current;
      if (!stage || touchedRef.current || turnShown) return;
      if (!clickCard(stage)) {
        if (tries < MAX_TRIES) later(RETRY_AFTER, () => showBack(tries + 1));
        return;
      }
      turnShown = true;
      later(SHOW_FRONT_AFTER, showFront);
    };
    const showFront = () => {
      const stage = stageRef.current;
      if (!stage || touchedRef.current) return;
      if (!clickCard(stage)) later(RETRY_AFTER, showFront);
    };
    // Wait for the drop-in to come to rest (or the visitor to scroll back).
    let resting = 0;
    const waitForRest = () => {
      const stage = stageRef.current;
      if (!stage || touchedRef.current) return;
      resting = cardAtRest(stage) ? resting + PROBE_EVERY : 0;
      if (resting >= REST_FOR) later(SHOW_BACK_AFTER_REST, showBack);
      else later(PROBE_EVERY, waitForRest);
    };
    later(PROBE_EVERY, waitForRest);
    return () => timers.forEach((timer) => window.clearTimeout(timer));
  }, []);

  const touch = () => {
    touchedRef.current = true;
    setTouched(true);
  };

  return (
    <div ref={stageRef} className="contact__stage" onPointerDown={touch}>
      <Lanyard
        frontImage={cardFront}
        backImage={cardBack}
        cardColor="#0d0a09"
        strapColor="#ff4b0b"
        anchor="left"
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
      />
      <p className="contact__hint" data-hidden={touched || undefined} aria-hidden="true">
        <span className="contact__hint-pointer">Drag it or click to flip</span>
        <span className="contact__hint-touch">Drag it or tap to flip</span>
      </p>
    </div>
  );
}
