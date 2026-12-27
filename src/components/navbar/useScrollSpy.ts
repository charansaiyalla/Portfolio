import { useEffect, useState } from 'react';

interface ScrollSpy {
  /** The page has scrolled past the very top. */
  scrolled: boolean;
  /** Id of the section the visitor is reading, or null if none exist yet. */
  active: string | null;
}

/**
 * Tracks scroll position for the navbar with one passive, frame-throttled
 * listener. State only changes when a value actually changes, so scrolling
 * does not re-render the navbar on every frame.
 *
 * A section is active once its top passes a reading line a little below the
 * navbar; at the very bottom of the page the last section wins, so short
 * final sections (Contact) can still become active. Sections are looked up
 * on every check, so ones added later are picked up without any wiring.
 */
export function useScrollSpy(ids: readonly string[], offset: number, enabled: boolean): ScrollSpy {
  const [scrolled, setScrolled] = useState(false);
  const [active, setActive] = useState<string | null>(null);

  useEffect(() => {
    if (!enabled) return;
    let frame = 0;

    const check = () => {
      frame = 0;
      setScrolled(window.scrollY > 8);

      const sections = ids
        .map((id) => document.getElementById(id))
        .filter((element): element is HTMLElement => element !== null);
      if (sections.length === 0) {
        setActive(null);
        return;
      }

      const line = offset + window.innerHeight * 0.3;
      const atBottom = window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 2;
      let current = sections[0].id;
      if (atBottom && window.scrollY > 0) {
        current = sections[sections.length - 1].id;
      } else {
        for (const section of sections) {
          if (section.getBoundingClientRect().top <= line) current = section.id;
        }
      }
      setActive(current);
    };

    const schedule = () => {
      if (!frame) frame = requestAnimationFrame(check);
    };

    check();
    window.addEventListener('scroll', schedule, { passive: true });
    window.addEventListener('resize', schedule);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener('scroll', schedule);
      window.removeEventListener('resize', schedule);
    };
  }, [ids, offset, enabled]);

  return { scrolled, active };
}
