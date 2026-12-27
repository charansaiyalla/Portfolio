import type { CSSProperties } from 'react';
import { Backdrop } from '../backdrop/Backdrop';
import '@fontsource-variable/inter-tight';
import '@fontsource-variable/jetbrains-mono';
import { CodePanel } from './CodePanel';
import { HeroContent } from './HeroContent';
import './hero.css';

interface HeroSectionProps {
  /** False while the intro still covers the screen; entrance plays when true. */
  revealed: boolean;
  /** False until the intro's pieces have formed the name. */
  nameVisible: boolean;
}

/** Split-screen hero: identity on the left, the runnable profile on the right. */
export function HeroSection({ revealed, nameVisible }: HeroSectionProps) {
  return (
    <section
      id="home"
      className={`hero${revealed ? ' hero--revealed' : ''}`}
      aria-labelledby="hero-name"
    >
      <Backdrop />

      <div className="hero__inner">
        <HeroContent nameVisible={nameVisible} />

        <div className="hero__panel hero-reveal" style={{ '--reveal-order': 3 } as CSSProperties}>
          <CodePanel />
        </div>
      </div>
    </section>
  );
}
