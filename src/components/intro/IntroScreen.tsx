import { useEffect, useRef, useState, type CSSProperties } from 'react';
import type { IntroPhase } from '../../hooks/useIntroAnimation';
import { usePrefersReducedMotion } from '../../hooks/usePrefersReducedMotion';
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

/** The loading text's letters start rising this long after the intro appears... */
const RISE_START = 200;
/** ...each taking this long to land, this far apart (intro.css reads all three). */
const RISE_DURATION = 500;
const RISE_STAGGER = 18;
/** A beat at 100% before the screen opens. */
const HOLD_AT_FULL = 200;
/** When the loading is skipped: just long enough for the full line to show. */
const HOLD_WHEN_SKIPPED = 150;

/** The name forms during the split (1s): from scrambled letters that
    settle into the name one after another, left to right. */
const FORM_START = 80;
const FORM_STAGGER = 30;
/** How long each letter scrambles before it settles. */
const FORM_SCRAMBLE = 260;
/** A new random letter this often while scrambling. */
const FORM_FLICKER = 45;
const GLYPHS = 'abcdefghijklmnopqrstuvwxyz#%&*+=/<>?';

const randomGlyph = () => GLYPHS[Math.floor(Math.random() * GLYPHS.length)];

/**
 * Opening title sequence, in the site's cinema frame. On the near-black of
 * the navbar and name bar: the CS. monogram and a counter above a thin line
 * that fills with a soft, glowing accent orange, and below it "Portfolio is
 * being cooked", its dots ticking, while the counter runs to 100%. Then the
 * screen splits along the line, which rides the bottom half down like a
 * cut: the top half lifts away and, as the bottom half settles into the
 * homepage's name bar, the loading text dissolves and the name forms in its
 * place, its letters scrambling and settling one by one, then the accent
 * dot (intro.css). It lands exactly where the bar shows the name, as the
 * homepage appears between the halves. On a reload in the same session
 * (`skipLoading`) it opens already loaded, the line full and the name in
 * place, and goes straight to the split.
 */
export function IntroScreen({ phase, loadDuration, skipLoading = false, onLoaded }: IntroScreenProps) {
  const reducedMotion = usePrefersReducedMotion();
  const [complete, setComplete] = useState(skipLoading);
  const [formed, setFormed] = useState(skipLoading);
  const fillRef = useRef<HTMLDivElement>(null);
  const countRef = useRef<HTMLSpanElement>(null);
  const nameRef = useRef<HTMLSpanElement>(null);
  const doneRef = useRef(onLoaded);

  useEffect(() => {
    doneRef.current = onLoaded;
  }, [onLoaded]);

  const timing = {
    '--rise-start': `${RISE_START}ms`,
    '--rise-duration': `${RISE_DURATION}ms`,
    '--rise-stagger': `${RISE_STAGGER}ms`,
  } as CSSProperties;

  useEffect(() => {
    if (!skipLoading) return;
    const timer = window.setTimeout(() => doneRef.current(), HOLD_WHEN_SKIPPED);
    return () => window.clearTimeout(timer);
  }, [skipLoading]);

  // The counter and the line, from 0 to 100%.
  useEffect(() => {
    if (skipLoading) return;
    let frame = 0;
    let start = 0;
    let timer = 0;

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

  // The split: the name forms from scrambled letters. Each letter keeps its
  // final width while it scrambles, so the line never jitters, and ends as
  // exactly the letter (and layout) of the name bar it lands on.
  useEffect(() => {
    if (phase !== 'revealing' || formed) return;
    const letters = [...(nameRef.current?.querySelectorAll<HTMLElement>('.intro__char') ?? [])];
    if (reducedMotion || letters.length === 0) {
      const timer = window.setTimeout(() => setFormed(true), 0);
      return () => window.clearTimeout(timer);
    }

    const finals = letters.map((letter) => letter.textContent ?? '');
    letters.forEach((letter) => {
      letter.style.width = `${letter.getBoundingClientRect().width}px`;
    });
    const lastFlip = letters.map(() => -Infinity);
    let frame = 0;
    let start = 0;

    const tick = (now: number) => {
      start ||= now;
      const elapsed = now - start;
      let settled = 0;
      letters.forEach((letter, index) => {
        const appearAt = FORM_START + index * FORM_STAGGER;
        const settleAt = appearAt + FORM_SCRAMBLE;
        if (elapsed < appearAt) return;
        letter.style.opacity = '1';
        if (elapsed >= settleAt) {
          if (letter.textContent !== finals[index]) letter.textContent = finals[index];
          settled += 1;
        } else if (elapsed - lastFlip[index] >= FORM_FLICKER) {
          letter.textContent = randomGlyph();
          lastFlip[index] = elapsed;
        }
      });
      if (settled < letters.length) {
        frame = requestAnimationFrame(tick);
      } else {
        letters.forEach((letter) => letter.style.removeProperty('width'));
        setFormed(true);
      }
    };

    frame = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(frame);
      letters.forEach((letter, index) => {
        letter.textContent = finals[index];
        letter.style.removeProperty('width');
      });
    };
  }, [phase, formed, reducedMotion]);

  return (
    <div
      className={[
        'intro',
        skipLoading && 'intro--instant',
        complete && 'intro--complete',
        phase === 'revealing' && 'intro--leaving',
        formed && 'intro--formed',
      ]
        .filter(Boolean)
        .join(' ')}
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
          {/* While loading; dissolves as the name forms. */}
          {!skipLoading && (
            <span className="intro__cooking">
              <Letters text={PROFILE.loadingText} className="intro__cook-char" />
              <span className="intro__cook-dots">
                <span>.</span>
                <span>.</span>
                <span>.</span>
              </span>
            </span>
          )}
          {/* One inline run, so the spaces between the words are kept. */}
          <span className="intro__name-run" ref={nameRef}>
            <Letters text={PROFILE.name} className="intro__char" />
            <span className="intro__dot">.</span>
          </span>
        </p>
      </div>
    </div>
  );
}
