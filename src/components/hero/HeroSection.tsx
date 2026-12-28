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
 * It fills the screen and stays put while the About section scrolls up over
 * it.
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
      </section>

      {/* Cinematic frame: the bottom bar, on top of the next section so both
          scroll as one piece. It slides up once the intro has finished and
          carries the name, ending in the accent dot like the CS. logo. The
          visually hidden h1 above already gives the name to screen readers. */}
      <div className={`hero-frame-bottom${revealed ? ' hero-frame-bottom--revealed' : ''}`} aria-hidden="true">
        {/* One inline run, laid out exactly like the intro's name (intro.css),
            which lands on it. */}
        <p className="hero-frame-bottom__name">
          <span>
            <Letters text={PROFILE.name} className="hero-frame-bottom__char" />
            <span className="hero-frame-bottom__dot">.</span>
          </span>
        </p>
      </div>
    </>
  );
}
