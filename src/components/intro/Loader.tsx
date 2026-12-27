import { useEffect, useRef, type RefObject } from 'react';

interface LoaderProps {
  duration: number;
  /** The bar itself, so the shatter effect can start exactly where it is. */
  barRef: RefObject<HTMLDivElement | null>;
  onComplete: () => void;
}

const HOLD_AT_FULL = 60;

/** Smooth start and finish, like a real load settling at 100%. */
const ease = (t: number) => 0.5 - 0.5 * Math.cos(Math.PI * t);

/** A thin labelled progress bar, filling over `duration`. */
export function Loader({ duration, barRef, onComplete }: LoaderProps) {
  const fillRef = useRef<HTMLDivElement>(null);
  const doneRef = useRef(onComplete);

  useEffect(() => {
    doneRef.current = onComplete;
  }, [onComplete]);

  useEffect(() => {
    let frame = 0;
    let start = 0;
    let finished = false;

    const tick = (now: number) => {
      if (!start) start = now;
      const t = Math.min(1, (now - start) / duration);
      const progress = ease(t);
      if (fillRef.current) fillRef.current.style.transform = `scaleX(${progress})`;

      if (t < 1) {
        frame = requestAnimationFrame(tick);
      } else if (!finished) {
        finished = true;
        window.setTimeout(() => doneRef.current(), HOLD_AT_FULL);
      }
    };

    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [duration]);

  return (
    <div className="loader" role="progressbar" aria-label="Loading portfolio" aria-valuemin={0} aria-valuemax={100}>
      <div className="loader__meta" aria-hidden="true">
        <span>Loading</span>
      </div>
      <div className="loader__track" ref={barRef}>
        <div className="loader__fill" ref={fillRef} />
      </div>
    </div>
  );
}
