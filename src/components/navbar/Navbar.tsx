import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import type { MouseEvent } from 'react';
import { NAV_SECTIONS } from '../../config/navigation';
import { LINKS } from '../../config/profile';
import { useMediaQuery } from '../../hooks/useMediaQuery';
import { usePrefersReducedMotion } from '../../hooks/usePrefersReducedMotion';
import { useScrollSpy } from './useScrollSpy';
import './navbar.css';

/** Matches --navbar-height in navbar.css (desktop). */
const NAVBAR_HEIGHT = 64;
/** Below this width the links move into the menu panel (navbar.css matches). */
const MOBILE_QUERY = '(max-width: 760px)';
const SECTION_IDS = NAV_SECTIONS.map((section) => section.id);

interface NavbarProps {
  /** False while the intro covers the screen: the bar stays hidden and inert. */
  visible: boolean;
}

/**
 * Fixed top navigation. Transparent over the top of the hero, it takes a
 * translucent blurred background once the page scrolls. Links scroll to their
 * sections (offset for the bar via scroll-padding-top in navbar.css) and the
 * section being read is highlighted. On small screens the links move into a
 * menu panel behind a hamburger button.
 */
export function Navbar({ visible }: NavbarProps) {
  const reducedMotion = usePrefersReducedMotion();
  const isMobile = useMediaQuery(MOBILE_QUERY);
  const { scrolled, active } = useScrollSpy(SECTION_IDS, NAVBAR_HEIGHT, visible);
  const [open, setOpen] = useState(false);
  const toggleRef = useRef<HTMLButtonElement>(null);

  // The panel only exists on small screens: widening the window closes it.
  const menuOpen = open && isMobile && visible;

  const closeMenu = useCallback((restoreFocus: boolean) => {
    setOpen(false);
    if (restoreFocus) toggleRef.current?.focus({ preventScroll: true });
  }, []);

  // While the panel is open the page behind it does not scroll. A layout
  // effect, so the lock is released before a link's scroll starts.
  useLayoutEffect(() => {
    if (!menuOpen) return;
    const { overflow } = document.body.style;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = overflow;
    };
  }, [menuOpen]);

  useEffect(() => {
    if (!menuOpen) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') closeMenu(true);
    };
    document.addEventListener('keydown', onKeyDown);
    return () => document.removeEventListener('keydown', onKeyDown);
  }, [menuOpen, closeMenu]);

  const scrollToSection = useCallback(
    (event: MouseEvent<HTMLAnchorElement>, id: string) => {
      event.preventDefault();
      const wasOpen = menuOpen;
      if (wasOpen) closeMenu(true);

      const behavior: ScrollBehavior = reducedMotion ? 'auto' : 'smooth';
      const go = () => {
        if (id === 'home') {
          window.scrollTo({ top: 0, behavior });
          return;
        }
        // Sections that are not built yet have no element: nothing to do.
        document.getElementById(id)?.scrollIntoView({ behavior, block: 'start' });
      };
      // After the menu has closed and the scroll lock is gone.
      if (wasOpen) requestAnimationFrame(go);
      else go();
    },
    [menuOpen, closeMenu, reducedMotion],
  );

  const links = NAV_SECTIONS.map(({ id, label }) => (
    <li key={id}>
      <a
        href={`#${id}`}
        className="navbar__link"
        aria-current={active === id ? 'location' : undefined}
        onClick={(event) => scrollToSection(event, id)}
      >
        {label}
      </a>
    </li>
  ));

  const resume = (
    <a className="navbar__resume" href={LINKS.resume} target="_blank" rel="noopener noreferrer">
      Resume
      <svg viewBox="0 0 12 12" width="10" height="10" aria-hidden="true" focusable="false">
        <path d="M3.5 2.5h6v6M9.5 2.5 2.5 9.5" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
      <span className="navbar__sr"> (PDF, opens in a new tab)</span>
    </a>
  );

  return (
    <header
      className="navbar"
      data-visible={visible || undefined}
      data-scrolled={scrolled || menuOpen || undefined}
      data-open={menuOpen || undefined}
      inert={!visible || undefined}
    >
      <nav className="navbar__inner" aria-label="Main">
        <a href="#home" className="navbar__logo" aria-label="Charan Sai Yalla, back to top" onClick={(event) => scrollToSection(event, 'home')}>
          CS<span aria-hidden="true">.</span>
        </a>

        <div className="navbar__desktop">
          <ul className="navbar__links">{links}</ul>
          {resume}
        </div>

        <button
          ref={toggleRef}
          type="button"
          className="navbar__toggle"
          aria-expanded={menuOpen}
          aria-controls="navbar-menu"
          aria-label={menuOpen ? 'Close menu' : 'Open menu'}
          onClick={() => setOpen((value) => !value)}
        >
          <span className="navbar__toggle-bar" aria-hidden="true" />
          <span className="navbar__toggle-bar" aria-hidden="true" />
        </button>
      </nav>

      <div className="navbar__scrim" aria-hidden="true" onClick={() => closeMenu(false)} />
      <div id="navbar-menu" className="navbar__menu" inert={!menuOpen || undefined}>
        <ul className="navbar__menu-links">{links}</ul>
        <div className="navbar__menu-footer">{resume}</div>
      </div>
    </header>
  );
}
