import { useRef } from 'react';
import type { IntroPhase } from '../../hooks/useIntroAnimation';
import { Backdrop } from '../backdrop/Backdrop';
import { Loader } from './Loader';
import { Shatter } from './Shatter';
import './intro.css';

interface IntroScreenProps {
  phase: Exclude<IntroPhase, 'done'>;
  reducedMotion: boolean;
  loadDuration: number;
  onLoaded: () => void;
  onLanded: () => void;
}

/**
 * Opening screen: a loading bar on the site backdrop. When it completes the
 * backdrop fades to reveal the hero, and the bar shatters into the hero name.
 */
export function IntroScreen({ phase, reducedMotion, loadDuration, onLoaded, onLanded }: IntroScreenProps) {
  const barRef = useRef<HTMLDivElement>(null);
  const leaving = phase !== 'loading';

  return (
    <>
      <div className={`intro${leaving ? ' intro--leaving' : ''}`}>
        <Backdrop />
        <div className="intro__stage">
          <Loader duration={loadDuration} barRef={barRef} onComplete={onLoaded} />
        </div>
      </div>
      {leaving && !reducedMotion && (
        <Shatter barRef={barRef} targetId="hero-name" handedOff={phase === 'revealing'} onLanded={onLanded} />
      )}
    </>
  );
}
