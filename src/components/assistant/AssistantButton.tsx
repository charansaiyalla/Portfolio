import { useRef, type Ref } from 'react';
import { useMagnetic, type MagnetOptions } from '../../hooks/useMagnetic';
import './assistant.css';

interface AssistantButtonProps {
  ref?: Ref<HTMLButtonElement>;
}

/** The magnet: reaches 150px out, the icon leaning a little further. */
const MAGNET: MagnetOptions = { reach: 150, pull: 0.4, lean: { selector: '.assistant__icon', amount: 0.4 } };

/**
 * The AI assistant's button, in the bottom-right corner of every page, like
 * a chat button. On the homepage it pops up where the name's letters collide
 * while scrolling (main/useHeroMorph.ts sets its --appear, --pop, --ring).
 * It is magnetic: as the pointer comes near, it leans towards it, its icon a
 * little further, and springs back as the pointer leaves. Chatting about the
 * portfolio comes later; for now it is only the button.
 */
export function AssistantButton({ ref }: AssistantButtonProps) {
  const buttonRef = useRef<HTMLButtonElement | null>(null);
  useMagnetic(buttonRef, MAGNET);

  const setRefs = (element: HTMLButtonElement | null) => {
    buttonRef.current = element;
    if (typeof ref === 'function') ref(element);
    else if (ref) ref.current = element;
  };

  return (
    <button ref={setRefs} type="button" className="assistant" aria-label="AI assistant (coming soon)">
      <svg className="assistant__icon" viewBox="0 0 24 24" aria-hidden="true">
        <path d="M12 5.5V3" />
        <circle cx="12" cy="2.6" r="1.1" className="assistant__fill" />
        <rect x="4.5" y="5.5" width="15" height="12.5" rx="4" />
        <path d="M2.5 10.5v3M21.5 10.5v3" />
        <circle cx="9.2" cy="11.4" r="1.35" className="assistant__fill" />
        <circle cx="14.8" cy="11.4" r="1.35" className="assistant__fill" />
        <path d="M9.8 14.9h4.4" />
      </svg>
      <span className="assistant__tag" aria-hidden="true">
        AI Assistant
      </span>
    </button>
  );
}

