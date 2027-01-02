/**
 * Smooth scrolling for the whole page. Every scroll by wheel, trackpad,
 * keyboard, the navbar, the logo or the scroll gauge sets a target, and the
 * page follows it like a critically damped spring: it starts gently (its
 * speed builds from rest, never jumping), may move quickly in between, and
 * settles gently, without overshooting. A hard flick, a sudden jump or a
 * slow nudge all start and land softly; only the speed in between differs.
 * More scrolling while it moves just moves the target, so it never stops
 * short or lurches.
 *
 * A trip to a section (the navbar, the logo, in-page links) is flown on a
 * set course instead: it takes off gently, speeds up, and lands softly
 * (ease-in-out), taking a little longer the further it goes. The landing
 * point is measured again every frame, so it lands exactly even if the
 * page above changes height on the way. Scrolling or touching during the
 * flight takes over from it at once.
 *
 * Touch scrolling is left to the browser (already smooth, with momentum),
 * as are scrolling inside boxes that scroll themselves, zooming (Ctrl +
 * wheel), sideways scrolling, and everything while the page is locked (the
 * intro, the mobile menu). With reduced motion on, nothing is smoothed and
 * jumps are instant. If the page is scrolled some other way (dragging a
 * scrollbar, find in page, a focus move), the spring simply starts again
 * from there.
 */

/** The spring's speed: higher settles sooner (about 4.7 / OMEGA seconds). */
const OMEGA = 8.5;
/** Pixels per line and the share of a screen per page, for wheel and keys. */
const LINE_PX = 40;
const PAGE_SHARE = 0.875;
/** Close enough to the target, and slow enough, to stop. */
const REST_PX = 0.4;
const REST_SPEED = 4;
/** A flight's length: FLIGHT_BASE ms plus FLIGHT_PER ms for the square root
 *  of the screens travelled (about 0.9s for one screen), within these. */
const FLIGHT_BASE = 600;
const FLIGHT_PER = 300;
const FLIGHT_MIN = 500;
const FLIGHT_MAX = 1600;

const maxScroll = () => Math.max(0, document.documentElement.scrollHeight - window.innerHeight);
const clampTop = (top: number) => Math.min(Math.max(0, top), maxScroll());
const reducedMotion = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;

let position = 0;
let velocity = 0;
let target = 0;
let frame = 0;
let lastTime = 0;
/** Where this engine last put the page, to tell its own scrolls apart. */
let placed = -1;

/** A flight on a set course: from where it set off to `to()`, measured
 *  every frame, over `duration` ms from `start`. */
interface Flight {
  from: number;
  to: () => number;
  start: number;
  duration: number;
}
let flight: Flight | null = null;

/** Ease-in-out (quartic): a gentle take-off and a soft landing. */
const takeOffAndLand = (t: number) => (t < 0.5 ? 8 * t ** 4 : 1 - (-2 * t + 2) ** 4 / 2);

/** The page cannot scroll right now (the intro or the mobile menu lock it). */
export function locked(): boolean {
  const root = getComputedStyle(document.documentElement).overflowY;
  const body = getComputedStyle(document.body).overflowY;
  return root === 'hidden' || body === 'hidden';
}

/** Takes over from wherever the page is, if something else moved it. */
function syncFromPage() {
  if (frame && Math.abs(window.scrollY - placed) <= 2) return;
  position = window.scrollY;
  target = position;
  velocity = 0;
}

function step(now: number) {
  // Seconds since the last frame, capped so a stalled tab cannot fling it.
  const dt = Math.min(0.034, (now - lastTime) / 1000 || 1 / 60);
  lastTime = now;

  if (flight) {
    const t = Math.min(1, Math.max(0, (now - flight.start) / flight.duration));
    const to = clampTop(flight.to());
    const next = flight.from + (to - flight.from) * takeOffAndLand(t);
    // Kept, so that a scroll during the flight carries on at its speed.
    velocity = (next - position) / dt;
    position = next;
    target = to;
    if (t >= 1) {
      flight = null;
      velocity = 0;
      frame = 0;
    } else {
      frame = requestAnimationFrame(step);
    }
    window.scrollTo({ top: position, behavior: 'instant' });
    placed = window.scrollY;
    return;
  }

  target = clampTop(target);
  const pull = OMEGA * OMEGA * (target - position) - 2 * OMEGA * velocity;
  velocity += pull * dt;
  position += velocity * dt;

  if (Math.abs(target - position) < REST_PX && Math.abs(velocity) < REST_SPEED) {
    position = target;
    velocity = 0;
    frame = 0;
  } else {
    frame = requestAnimationFrame(step);
  }
  // 'instant': html has scroll-behavior: smooth (index.css), which would
  // otherwise animate every small step on its own.
  window.scrollTo({ top: position, behavior: 'instant' });
  placed = window.scrollY;
}

function run() {
  if (frame) return;
  lastTime = performance.now();
  frame = requestAnimationFrame(step);
}

/** Glides the page to `top` (px from the top of the document). */
export function smoothScrollTo(top: number): void {
  if (reducedMotion()) {
    cancelAnimationFrame(frame);
    frame = 0;
    flight = null;
    window.scrollTo({ top: clampTop(top), behavior: 'instant' });
    return;
  }
  syncFromPage();
  flight = null;
  target = clampTop(top);
  run();
}

/** Moves the glide's target by `delta` px. */
function scrollByDelta(delta: number) {
  syncFromPage();
  flight = null;
  target = clampTop(target + delta);
  run();
}

/** Whether a glide or a flight is moving the page right now. */
export function isGliding(): boolean {
  return frame !== 0;
}

/** Flies the page to `to()` px (measured again every frame). */
function flyTo(to: () => number) {
  if (reducedMotion()) {
    smoothScrollTo(to());
    return;
  }
  syncFromPage();
  const screens = Math.abs(clampTop(to()) - position) / Math.max(1, window.innerHeight);
  const duration = Math.min(FLIGHT_MAX, Math.max(FLIGHT_MIN, FLIGHT_BASE + FLIGHT_PER * Math.sqrt(screens)));
  flight = { from: position, to, start: performance.now(), duration };
  run();
}

/** Flies to the top of the page. */
export function smoothScrollToTop(): void {
  flyTo(() => 0);
}

/**
 * Flies to an element, landing below the fixed navbar (its height is the
 * page's `scroll-padding-top`, navbar.css).
 */
export function smoothScrollToElement(element: Element): void {
  flyTo(() => {
    const padding = parseFloat(getComputedStyle(document.documentElement).scrollPaddingTop) || 0;
    return element.getBoundingClientRect().top + window.scrollY - padding;
  });
}

/** An element between the event's target and the page that can itself scroll that way. */
function scrollsItself(from: EventTarget | null, delta: number) {
  for (let node = from instanceof Element ? from : null; node && node !== document.body; node = node.parentElement) {
    const { overflowY } = getComputedStyle(node);
    if ((overflowY === 'auto' || overflowY === 'scroll') && node.scrollHeight > node.clientHeight) {
      const atTop = node.scrollTop <= 0;
      const atBottom = node.scrollTop + node.clientHeight >= node.scrollHeight - 1;
      if ((delta < 0 && !atTop) || (delta > 0 && !atBottom)) return true;
    }
  }
  return false;
}

function onWheel(event: WheelEvent) {
  if (event.defaultPrevented || event.ctrlKey || reducedMotion()) return;
  const unit = event.deltaMode === 1 ? LINE_PX : event.deltaMode === 2 ? window.innerHeight * PAGE_SHARE : 1;
  const delta = event.deltaY * unit;
  if (!delta || Math.abs(event.deltaX) > Math.abs(event.deltaY)) return;
  if (locked() || scrollsItself(event.target, delta)) return;
  event.preventDefault();
  scrollByDelta(delta);
}

function onKeyDown(event: KeyboardEvent) {
  if (event.defaultPrevented || event.altKey || event.ctrlKey || event.metaKey || reducedMotion() || locked()) return;
  const focus = event.target as HTMLElement | null;
  if (focus?.closest('input, textarea, select, [contenteditable="true"], [role="slider"], [role="listbox"]')) return;
  // Space on a button or link activates it instead.
  if (event.key === ' ' && focus?.closest('button, a, summary')) return;
  const page = window.innerHeight * PAGE_SHARE;
  const moves: Record<string, number | 'top' | 'bottom'> = {
    ArrowDown: LINE_PX * 2,
    ArrowUp: -LINE_PX * 2,
    PageDown: page,
    PageUp: -page,
    ' ': event.shiftKey ? -page : page,
    Home: 'top',
    End: 'bottom',
  };
  const move = moves[event.key];
  if (move === undefined || (typeof move === 'number' && scrollsItself(focus, move))) return;
  event.preventDefault();
  if (move === 'top') smoothScrollTo(0);
  else if (move === 'bottom') smoothScrollTo(maxScroll());
  else scrollByDelta(move);
}

/** Ends a glide at once, where it is (a new page is shown). */
export function stopSmoothScroll(): void {
  cancelAnimationFrame(frame);
  frame = 0;
  flight = null;
  velocity = 0;
  position = target = window.scrollY;
}

/** A press or touch takes the page back from a glide at once. */
function onTakeOver() {
  if (!frame) return;
  cancelAnimationFrame(frame);
  frame = 0;
  flight = null;
  syncFromPage();
}

/** Starts smoothing the page's scrolling; returns a function that stops it. */
export function initSmoothScroll(): () => void {
  position = target = window.scrollY;
  window.addEventListener('wheel', onWheel, { passive: false });
  window.addEventListener('keydown', onKeyDown);
  window.addEventListener('touchstart', onTakeOver, { passive: true });
  return () => {
    cancelAnimationFrame(frame);
    frame = 0;
    flight = null;
    window.removeEventListener('wheel', onWheel);
    window.removeEventListener('keydown', onKeyDown);
    window.removeEventListener('touchstart', onTakeOver);
  };
}
