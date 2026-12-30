import { Fragment, useEffect, useState, type CSSProperties } from 'react';
import { usePrefersReducedMotion } from '../../hooks/usePrefersReducedMotion';

/** Position in a CSS stagger (hero.css). */
const order = (index: number) => ({ '--i': index }) as CSSProperties;

/**
 * A heading whose letters rise into place one after another once `active`
 * (hero.css). Each word's letters are kept together, so where the heading
 * wraps (phones) it breaks between words. Screen readers get the heading
 * as words, not letters.
 */
export function RisingHeading({ text, className }: { text: string; className: string }) {
  // Each letter keeps its place in the whole text (spaces counted) for the
  // stagger, as when the letters were not grouped.
  const words: { word: string; start: number }[] = [];
  let start = 0;
  for (const word of text.split(' ')) {
    words.push({ word, start });
    start += [...word].length + 1;
  }
  return (
    <h2 className={`${className} rise`} aria-label={text}>
      {words.map(({ word, start: first }, wordIndex) => (
        <Fragment key={first}>
          {wordIndex > 0 && ' '}
          <span className="rise__word" aria-hidden="true">
            {[...word].map((char, offset) => (
              <span key={offset} className="rise__char" style={order(first + offset)}>
                {char}
              </span>
            ))}
          </span>
        </Fragment>
      ))}
    </h2>
  );
}

/**
 * A heading typed out character by character, like code, once `active`,
 * behind a blinking caret that fades away when the typing is done. With
 * reduced motion it is shown whole at once, with no caret.
 */
export function TypedHeading({
  text,
  className,
  active,
  delay = 600,
  speed = 48,
}: {
  text: string;
  className: string;
  active: boolean;
  delay?: number;
  speed?: number;
}) {
  const reducedMotion = usePrefersReducedMotion();
  const [typed, setTyped] = useState(0);

  useEffect(() => {
    if (!active || reducedMotion) return;
    let interval = 0;
    const timeout = window.setTimeout(() => {
      interval = window.setInterval(() => {
        setTyped((count) => {
          if (count + 1 >= text.length) window.clearInterval(interval);
          return Math.min(text.length, count + 1);
        });
      }, speed);
    }, delay);
    return () => {
      window.clearTimeout(timeout);
      window.clearInterval(interval);
    };
  }, [active, reducedMotion, text, delay, speed]);

  const shown = reducedMotion ? text.length : typed;
  const done = shown >= text.length;

  return (
    <h2 className={`${className} typed`} aria-label={text}>
      <span aria-hidden="true">{text.slice(0, shown)}</span>
      {!reducedMotion && <span className={`typed__caret${done ? ' typed__caret--done' : ''}`} aria-hidden="true" />}
    </h2>
  );
}

/**
 * The skills, separated by dots, each kept on one line. Once the homepage
 * is revealed they appear one after another (hero.css); the one under the
 * pointer is highlighted with an accent underline (hover only, in CSS).
 */
export function SkillList({ skills }: { skills: readonly string[] }) {
  return (
    <p className="hero__text">
      {skills.map((skill, index) => (
        <Fragment key={skill}>
          <span className="hero__skill" style={order(index)}>
            <span className="hero__skill-name">{skill}</span>
            {index < skills.length - 1 && <span className="hero__skill-sep"> ·</span>}
          </span>{' '}
        </Fragment>
      ))}
    </p>
  );
}
