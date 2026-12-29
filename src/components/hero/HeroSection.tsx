import '@fontsource-variable/inter-tight';
import '@fontsource-variable/jetbrains-mono';
import { PROFILE } from '../../config/profile';
import { Letters } from '../common/Letters';
import { RisingHeading, SkillList, TypedHeading } from './HeroText';
import { BlinkingPortrait } from './portrait/BlinkingPortrait';
import './hero.css';

interface HeroSectionProps {
  /** False while the intro still covers the screen: the content waits to
   *  fade in and the eyes do not blink yet. */
  revealed: boolean;
}

/**
 * Homepage hero: full-stack development and its stack on the left, the
 * portrait in the centre (still, its eyes blinking now and then), AI / ML
 * engineering and its topics on the right, framed by the navbar on top and
 * a cinema bar along the bottom.
 * It fills the screen and stays put while the page scrolls: first for a
 * while on its own, as the name in the bar turns into the assistant button
 * and the picture pushes the bar away (main/useHeroMorph.ts), then while
 * the About section scrolls up over it.
 */
export function HeroSection({ revealed }: HeroSectionProps) {
  return (
    <>
        <section id="home" className={`hero${revealed ? ' hero--revealed' : ''}`} aria-labelledby="hero-title">
        <h1 id="hero-title" className="hero__sr">
          {PROFILE.name}
        </h1>

        <div className="hero__stage">
          <div className="hero__side hero__side--fullstack">
            <RisingHeading className="hero__heading" text={PROFILE.fullStack.heading} />
            <SkillList skills={PROFILE.fullStack.skills} />
          </div>

          {/* Phones only (hero.css): the name, a word to a line, in place of
              the two text columns. The h1 above already names the page for
              screen readers. */}
          <p className="hero__name" aria-hidden="true">
            {PROFILE.name.split(' ').map((word, index, words) => (
              <span key={word} className="hero__name-line">
                {word}
                {index === words.length - 1 && <span className="hero__name-dot">.</span>}
              </span>
            ))}
          </p>

          <div className="hero__portrait">
            <BlinkingPortrait alt={PROFILE.portraitAlt} active={revealed} />
          </div>

          <div className="hero__side hero__side--aiml">
            <TypedHeading
              className="hero__heading hero__heading--code"
              text={PROFILE.aiMl.heading}
              active={revealed}
              delay={350}
              speed={28}
            />
            <SkillList skills={PROFILE.aiMl.skills} />
          </div>
        </div>

        {/* Cinematic frame: the bottom bar. It slides up once the intro has
            finished and carries the name, ending in the accent dot like the CS.
            logo. Scrolling, its black squeezes away to the bottom edge while
            the name turns into the assistant button (useHeroMorph). The
            visually hidden h1 above already gives the name to screen readers. */}
        <div className={`hero-frame-bottom${revealed ? ' hero-frame-bottom--revealed' : ''}`} aria-hidden="true">
          <div className="hero-frame-bottom__fill" />
          {/* One inline run, laid out exactly like the intro's name (intro.css),
              which lands on it. */}
          <p className="hero-frame-bottom__name">
            <span className="hero-frame-bottom__run">
              <Letters text={PROFILE.name} className="hero-frame-bottom__char" />
              <span className="hero-frame-bottom__dot">.</span>
            </span>
          </p>
        </div>
      </section>

      {/* Scrolled through while the hero stays and the name turns into the
          assistant button (hero.css, useHeroMorph). */}
      <div className="hero-hold" aria-hidden="true" />
    </>
  );
}
