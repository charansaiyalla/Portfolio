import { useState, type JSX } from 'react';
import { nextTheme, setReading, useShownTheme, type ShownTheme } from './reading';

const ORDER: readonly ShownTheme[] = ['light', 'sepia', 'dark'];
const LABELS: Record<ShownTheme, string> = { light: 'Light', sepia: 'Sepia', dark: 'Dark' };

function SunIcon() {
  return (
    <svg viewBox="0 0 16 16" width="16" height="16" aria-hidden="true" focusable="false">
      <circle cx="8" cy="8" r="3" fill="currentColor" />
      <path
        d="M8 1.5v1.6M8 12.9v1.6M1.5 8h1.6M12.9 8h1.6M3.4 3.4l1.1 1.1M11.5 11.5l1.1 1.1M3.4 12.6l1.1-1.1M11.5 4.5l1.1-1.1"
        stroke="currentColor"
        strokeWidth="1.4"
        strokeLinecap="round"
      />
    </svg>
  );
}

// An open book: warm paper for reading.
function BookIcon() {
  return (
    <svg viewBox="0 0 16 16" width="16" height="16" aria-hidden="true" focusable="false">
      <path
        d="M8 4.2C6.7 3.2 4.8 2.8 2.5 3v9.4c2.3-.2 4.2.2 5.5 1.2 1.3-1 3.2-1.4 5.5-1.2V3c-2.3-.2-4.2.2-5.5 1.2zM8 4.2v9.4"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.4"
        strokeLinejoin="round"
      />
    </svg>
  );
}

function MoonIcon() {
  return (
    <svg viewBox="0 0 16 16" width="16" height="16" aria-hidden="true" focusable="false">
      <path d="M13.2 10.1A5.6 5.6 0 0 1 5.9 2.8a5.6 5.6 0 1 0 7.3 7.3z" fill="currentColor" />
    </svg>
  );
}

const ICONS: Record<ShownTheme, () => JSX.Element> = { light: SunIcon, sepia: BookIcon, dark: MoonIcon };

/**
 * The Blogs page's theme: a round button holding a small dial of three
 * icons, sun, book and moon (Light, Sepia, Dark). Each click turns the dial
 * a third of the way round, always the same way, bringing the next theme's
 * icon into the button as the current one swings out.
 */
export function ThemeToggle() {
  const shown = useShownTheme();
  const index = ORDER.indexOf(shown);
  // Thirds of a turn so far. Only ever grows, so the dial never spins back;
  // lined up with the theme showing (which can also change elsewhere).
  const [turns, setTurns] = useState(index);
  const aligned = turns + ((index - (turns % 3) + 3) % 3);
  const next = nextTheme(shown);

  return (
    <button
      type="button"
      className="theme-toggle"
      aria-label={`Theme: ${LABELS[shown]}. Switch to ${LABELS[next]}`}
      onClick={() => {
        setTurns(aligned + 1);
        setReading({ theme: next });
      }}
    >
      <span className="theme-toggle__dial" style={{ transform: `rotate(${-aligned * 120}deg)` }} aria-hidden="true">
        {ORDER.map((theme, at) => {
          const Icon = ICONS[theme];
          return (
            <span
              key={theme}
              className="theme-toggle__icon"
              data-current={theme === shown || undefined}
              style={{ transform: `rotate(${at * 120}deg) translateY(calc(-1 * var(--dial-radius)))` }}
            >
              <Icon />
            </span>
          );
        })}
      </span>
    </button>
  );
}
