import { useEffect, useRef, type PointerEvent } from 'react';
import { useMediaQuery } from '../../hooks/useMediaQuery';
import { smoothScrollTo } from '../../utils/smoothScroll';
import './scroll-progress.css';

/** Screens used with a mouse or trackpad, at least tablet-wide. */
const POINTER_QUERY = '(hover: hover) and (pointer: fine) and (min-width: 768px)';

const maxScroll = () => document.documentElement.scrollHeight - window.innerHeight;

/**
 * Vertical scroll progress on the right edge of the screen: an accent line
 * fills a thin track from top to bottom, led by a small dot. It stands in
 * for the browser's scrollbar, which is hidden (index.css), and works like
 * one: click the track to glide to that point of the page, or drag the dot
 * (or the track) to scroll along with it. Shown only on screens used with a
 * mouse; touch screens scroll by touch.
 *
 * Progress is written straight to the element (once per frame while
 * scrolling), so scrolling never re-renders React. Keyboard and screen
 * reader users scroll the page as usual, so it is hidden from them.
 */
export function ScrollProgress({ visible }: { visible: boolean }) {
  const enabled = useMediaQuery(POINTER_QUERY);
  const ref = useRef<HTMLDivElement>(null);
  const trackRef = useRef<HTMLDivElement>(null);
  const dragRef = useRef<{ pointerId: number; moved: boolean; startY: number } | null>(null);

  useEffect(() => {
    const root = ref.current;
    if (!enabled || !visible || !root) return;
    let frame = 0;
    const update = () => {
      frame = 0;
      const max = maxScroll();
      const progress = max > 0 ? Math.min(1, Math.max(0, window.scrollY / max)) : 0;
      root.style.setProperty('--progress', progress.toFixed(4));
    };
    const schedule = () => {
      if (!frame) frame = requestAnimationFrame(update);
    };
    update();
    window.addEventListener('scroll', schedule, { passive: true });
    window.addEventListener('resize', schedule);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener('scroll', schedule);
      window.removeEventListener('resize', schedule);
    };
  }, [enabled, visible]);

  /** Fraction of the track (0 top, 1 bottom) at this pointer position. */
  const fractionAt = (clientY: number) => {
    const track = trackRef.current?.getBoundingClientRect();
    if (!track || !track.height) return 0;
    return Math.min(1, Math.max(0, (clientY - track.top) / track.height));
  };


  const onPointerDown = (event: PointerEvent<HTMLDivElement>) => {
    if (event.button !== 0) return;
    event.preventDefault();
    event.currentTarget.setPointerCapture(event.pointerId);
    dragRef.current = { pointerId: event.pointerId, moved: false, startY: event.clientY };
    ref.current?.setAttribute('data-dragging', '');
  };

  const onPointerMove = (event: PointerEvent<HTMLDivElement>) => {
    const drag = dragRef.current;
    if (!drag || drag.pointerId !== event.pointerId) return;
    // A few pixels of movement turn the press into a drag: the page follows.
    if (!drag.moved && Math.abs(event.clientY - drag.startY) < 3) return;
    drag.moved = true;
    // Followed smoothly, like every other scroll (utils/smoothScroll).
    smoothScrollTo(fractionAt(event.clientY) * maxScroll());
  };

  const endDrag = (event: PointerEvent<HTMLDivElement>, cancelled: boolean) => {
    const drag = dragRef.current;
    if (!drag || drag.pointerId !== event.pointerId) return;
    dragRef.current = null;
    ref.current?.removeAttribute('data-dragging');
    // A click (no drag) glides to that point (instant with reduced motion).
    if (!drag.moved && !cancelled) smoothScrollTo(fractionAt(event.clientY) * maxScroll());
  };

  if (!enabled) return null;

  return (
    <div ref={ref} className="scroll-progress" data-visible={visible || undefined} aria-hidden="true">
      <div
        className="scroll-progress__hit"
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={(event) => endDrag(event, false)}
        onPointerCancel={(event) => endDrag(event, true)}
      >
        <div ref={trackRef} className="scroll-progress__track">
          <div className="scroll-progress__fill" />
          <div className="scroll-progress__head" />
        </div>
      </div>
    </div>
  );
}
