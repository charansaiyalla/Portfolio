import { useEffect, useRef, useState, type CSSProperties } from 'react';
import type { IntroPhase } from '../../hooks/useIntroAnimation';
import { PROFILE } from '../../config/profile';
import { Letters } from '../common/Letters';
import './intro.css';

interface IntroScreenProps {
  phase: Exclude<IntroPhase, 'done'>;
  loadDuration: number;
  /** Already played this session: open fully loaded and go straight to the split. */
  skipLoading?: boolean;
  onLoaded: () => void;
}

/** The name's letters start rising this long after the intro appears... */
const RISE_START = 200;
/** ...each taking this long to land (intro.css reads both). */
const RISE_DURATION = 500;
/** A beat at 100% for the accent dot to land before the screen opens. */
const HOLD_AT_FULL = 200;
/** When the loading is skipped: just long enough for the full line to show. */
const HOLD_WHEN_SKIPPED = 150;

/**
 * Opening title sequence, in the site's cinema frame. On the near-black of
 * the navbar and name bar: the CS. monogram and a counter above a thin line,
 * and the name rising in below it letter by letter. The line fills with a
 * soft, glowing accent orange in step with the name: it starts with the
 * first letter and reaches 100% as the last one lands, so loading takes no
 * extra time. Then the accent dot lands after the name and the screen
 * splits along the line, which rides the bottom half down like a cut. The top half lifts away, and the bottom
 * half settles into the homepage's name bar, carrying the name into place,
 * as the homepage appears between them (intro.css). On a reload in the same
 * session (`skipLoading`) it opens already loaded, the line full and the
 * name in place, and goes straight to the split.
 */
export function IntroScreen({ phase, loadDuration, skipLoading = false, onLoaded }: IntroScreenProps) {
  const [complete, setComplete] = useState(skipLoading);
  const fillRef = useRef<HTMLDivElement>(null);
  const countRef = useRef<HTMLSpanElement>(null);
  const doneRef = useRef(onLoaded);

  useEffect(() => {
    doneRef.current = onLoaded;
  }, [onLoaded]);

  // The letters' stagger, so the last one lands exactly when loading ends.
  const stagger = Math.max(0, (loadDuration - RISE_DURATION) / (PROFILE.name.length - 1));
  const timing = {
    '--rise-start': `${RISE_START}ms`,
    '--rise-duration': `${RISE_DURATION}ms`,
    '--rise-stagger': `${stagger}ms`,
  } as CSSProperties;

  useEffect(() => {
    if (!skipLoading) return;
    const timer = window.setTimeout(() => doneRef.current(), HOLD_WHEN_SKIPPED);
    return () => window.clearTimeout(timer);
  }, [skipLoading]);

  useEffect(() => {
    if (skipLoading) return;
    let frame = 0;
    let start = 0;
    let timer = 0;

    // The same clock as the letters: from the first letter starting to rise
    // to the last one landing, at the pace they appear (linear).
    const tick = (now: number) => {
      start ||= now;
      const progress = Math.min(1, Math.max(0, (now - start - RISE_START) / loadDuration));
      // Written straight to the DOM: no React render per frame.
      if (fillRef.current) fillRef.current.style.transform = `scaleX(${progress})`;
      if (countRef.current) countRef.current.textContent = String(Math.round(progress * 100)).padStart(3, '0');

      if (progress < 1) {
        frame = requestAnimationFrame(tick);
      } else {
        setComplete(true);
        timer = window.setTimeout(() => doneRef.current(), HOLD_AT_FULL);
      }
    };

    frame = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(frame);
      window.clearTimeout(timer);
    };
  }, [loadDuration, skipLoading]);

  return (
    <div
      className={`intro${skipLoading ? ' intro--instant' : ''}${complete ? ' intro--complete' : ''}${phase === 'revealing' ? ' intro--leaving' : ''}`}
      style={timing}
      role="progressbar"
      aria-label="Loading portfolio"
      aria-valuemin={0}
      aria-valuemax={100}
    >
      {/* Top half: lifts away. */}
      <div className="intro__panel intro__panel--top" aria-hidden="true">
        <div className="intro__row">
          <span className="intro__logo">
            CS<span>.</span>
          </span>
          <span className="intro__label">Portfolio</span>
          <span className="intro__count" ref={countRef}>
            {skipLoading ? '100' : '000'}
          </span>
        </div>
        {/* The cut's other side: glows on this half's edge as it lifts. */}
        <div className="intro__edge" />
      </div>

      {/* Bottom half: settles into the homepage's name bar, the glowing
          line on its top edge dragging it down as the screen splits. */}
      <div className="intro__panel intro__panel--bottom" aria-hidden="true">
        <div className="intro__line">
          <div className="intro__fill" ref={fillRef} style={skipLoading ? { transform: 'scaleX(1)' } : undefined} />
        </div>
        <p className="intro__name">
          {/* One inline run, so the spaces between the words are kept. */}
          <span>
            <Letters text={PROFILE.name} className="intro__char" />
            <span className="intro__dot">.</span>
          </span>
        </p>
      </div>
    </div>
  );
}
