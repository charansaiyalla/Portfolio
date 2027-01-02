import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import type { MouseEvent, ReactNode } from 'react';
import { NAV_PAGES, NAV_SECTIONS, SPY_SECTION_IDS } from '../../config/navigation';
import { LINKS } from '../../config/profile';
import { useMagnetic, type MagnetOptions } from '../../hooks/useMagnetic';
import { useMediaQuery } from '../../hooks/useMediaQuery';
import { RouteLink } from '../../router/RouteLink';
import { navigate, type Route } from '../../router/router';
import { smoothScrollToElement, smoothScrollToTop } from '../../utils/smoothScroll';
import { LeetCodeIcon } from '../common/LeetCodeIcon';
import { useScrollSpy } from './useScrollSpy';
import './navbar.css';

/** Matches --navbar-height in navbar.css (desktop). */
const NAVBAR_HEIGHT = 60;
/** A faint magnet for the profile icons: a few pixels at most. */
const ICON_MAGNET: MagnetOptions = { reach: 56, pull: 0.18 };

/** Below this width the links move into the menu panel (navbar.css matches). */
const MOBILE_QUERY = '(max-width: 899.98px)';

interface NavbarProps {
  /** The bar slides in and its links are usable; until then it is hidden and inert. */
  visible: boolean;
  /** The page showing: on the portfolio the section links scroll; elsewhere
   *  (the blogs) they lead back to the portfolio, at that section. */
  route: Route;
}

function GitHubIcon() {
  return (
    <svg viewBox="0 0 16 16" width="20" height="20" aria-hidden="true" focusable="false">
      <path
        fill="currentColor"
        d="M8 0C3.58 0 0 3.58 0 8c0 3.54 2.29 6.53 5.47 7.59.4.07.55-.17.55-.38 0-.19-.01-.82-.01-1.49-2.01.37-2.53-.49-2.69-.94-.09-.23-.48-.94-.82-1.13-.28-.15-.68-.52-.01-.53.63-.01 1.08.58 1.23.82.72 1.21 1.87.87 2.33.66.07-.52.28-.87.51-1.07-1.78-.2-3.64-.89-3.64-3.95 0-.87.31-1.59.82-2.15-.08-.2-.36-1.02.08-2.12 0 0 .67-.21 2.2.82.64-.18 1.32-.27 2-.27.68 0 1.36.09 2 .27 1.53-1.04 2.2-.82 2.2-.82.44 1.1.16 1.92.08 2.12.51.56.82 1.27.82 2.15 0 3.07-1.87 3.75-3.65 3.95.29.25.54.73.54 1.48 0 1.07-.01 1.93-.01 2.2 0 .21.15.46.55.38A8.013 8.013 0 0016 8c0-4.42-3.58-8-8-8z"
      />
    </svg>
  );
}

function LinkedInIcon() {
  return (
    <svg viewBox="0 0 16 16" width="19" height="19" aria-hidden="true" focusable="false">
      <path
        fill="currentColor"
        d="M13.63 13.63h-2.37V9.92c0-.89-.02-2.03-1.24-2.03-1.24 0-1.43.97-1.43 1.97v3.77H6.22V6h2.27v1.04h.03c.32-.6 1.09-1.24 2.25-1.24 2.4 0 2.85 1.58 2.85 3.64v4.19zM3.54 4.96a1.37 1.37 0 110-2.75 1.37 1.37 0 010 2.75zM4.73 13.63H2.35V6h2.38v7.63zM14.82 0H1.18C.53 0 0 .52 0 1.15v13.7C0 15.48.53 16 1.18 16h13.64c.65 0 1.18-.52 1.18-1.15V1.15C16 .52 15.47 0 14.82 0z"
      />
    </svg>
  );
}

function InstagramIcon() {
  return (
    <svg viewBox="0 0 16 16" width="19" height="19" aria-hidden="true" focusable="false">
      <rect x="1.6" y="1.6" width="12.8" height="12.8" rx="3.7" fill="none" stroke="currentColor" strokeWidth="1.5" />
      <circle cx="8" cy="8" r="3.05" fill="none" stroke="currentColor" strokeWidth="1.5" />
      <circle cx="11.85" cy="4.15" r="0.95" fill="currentColor" />
    </svg>
  );
}

function ResumeIcon() {
  return (
    <svg viewBox="0 0 16 16" width="19" height="19" aria-hidden="true" focusable="false">
      <path
        d="M9.5 1.75H4.25a1 1 0 0 0-1 1v10.5a1 1 0 0 0 1 1h7.5a1 1 0 0 0 1-1V5L9.5 1.75Z M9.25 1.75V5.25h3.5 M5.75 8.5h4.5 M5.75 11h4.5"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.3"
        strokeLinejoin="round"
        strokeLinecap="round"
      />
    </svg>
  );
}

interface SocialLink {
  href: string;
  /** Full name for screen readers. */
  label: string;
  /** Shown in a small tag below the icon on hover. */
  name: string;
  icon: ReactNode;
}

const SOCIAL: SocialLink[] = [
  { href: LINKS.github, label: 'GitHub profile (opens in a new tab)', name: 'GitHub', icon: <GitHubIcon /> },
  { href: LINKS.linkedin, label: 'LinkedIn profile (opens in a new tab)', name: 'LinkedIn', icon: <LinkedInIcon /> },
  { href: LINKS.leetcode, label: 'LeetCode profile (opens in a new tab)', name: 'LeetCode', icon: <LeetCodeIcon /> },
  { href: LINKS.instagram, label: 'Instagram profile (opens in a new tab)', name: 'Instagram', icon: <InstagramIcon /> },
  { href: LINKS.resume, label: 'Resume (PDF, opens in a new tab)', name: 'Resume', icon: <ResumeIcon /> },
];

/**
 * Fixed top navigation: a slim black bar with the monogram in the left
 * corner, section links in the centre and profile icons in the right corner;
 * always the same slim height. Links scroll to their sections (offset for the bar via scroll-padding-top in navbar.css) and the
 * section being read is highlighted. Blogs, after them, is a page of its
 * own. On small screens the links move into a menu panel behind a
 * hamburger button.
 */
export function Navbar({ visible, route }: NavbarProps) {
  const onHome = route.name === 'home';
  const isMobile = useMediaQuery(MOBILE_QUERY);
  const spy = useScrollSpy(SPY_SECTION_IDS, NAVBAR_HEIGHT, visible && onHome);
  const active = onHome ? spy.active : null;
  // Off the portfolio the bar always has its bottom edge.
  const scrolled = spy.scrolled || !onHome;
  const [open, setOpen] = useState(false);
  const toggleRef = useRef<HTMLButtonElement>(null);
  const socialRef = useRef<HTMLDivElement>(null);
  // The profile icons drift very slightly towards a nearby pointer.
  useMagnetic(socialRef, ICON_MAGNET, '.navbar__icon');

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

      // From another page: back to the portfolio, opening at that section.
      if (!onHome) {
        navigate(id === 'home' ? '/' : `/#${id}`);
        return;
      }

      // Flies there, taking off and landing gently (instant with reduced
      // motion; utils/smoothScroll).
      const go = () => {
        if (id === 'home') {
          smoothScrollToTop();
          return;
        }
        // Sections that are not built yet have no element: nothing to do.
        const section = document.getElementById(id);
        if (section) smoothScrollToElement(section);
      };
      // After the menu has closed and the scroll lock is gone.
      if (wasOpen) requestAnimationFrame(go);
      else go();
    },
    [menuOpen, closeMenu, onHome],
  );

  const sectionHref = (id: string) => (onHome ? `#${id}` : id === 'home' ? '/' : `/#${id}`);
  const onBlogs = route.name === 'blogs' || route.name === 'post';

  const renderLinks = () => [
    ...NAV_SECTIONS.map(({ id, label }) => (
      <li key={id}>
        <a
          href={sectionHref(id)}
          className="navbar__link"
          aria-current={active === id ? 'location' : undefined}
          onClick={(event) => scrollToSection(event, id)}
        >
          {label}
        </a>
      </li>
    )),
    ...NAV_PAGES.map(({ path, label }) => (
      <li key={path}>
        <RouteLink
          to={path}
          className="navbar__link"
          aria-current={onBlogs ? (route.name === 'blogs' ? 'page' : 'true') : undefined}
          onClick={() => {
            if (menuOpen) closeMenu(false);
          }}
        >
          {label}
        </RouteLink>
      </li>
    )),
  ];

  const social = (
    <ul className="navbar__social" aria-label="Profiles">
      {SOCIAL.map(({ href, label, name, icon }) => (
        <li key={href}>
          <a className="navbar__icon" href={href} target="_blank" rel="noopener noreferrer" aria-label={label}>
            {icon}
            {/* A small tag below the icon on hover and keyboard focus
                (navbar.css); the aria-label already names the link. */}
            <span className="navbar__icon-name" aria-hidden="true">
              {name}
            </span>
          </a>
        </li>
      ))}
    </ul>
  );

  return (
    <header
      className="navbar"
      data-bar={visible || undefined}
      data-visible={visible || undefined}
      data-scrolled={scrolled || menuOpen || undefined}
      data-open={menuOpen || undefined}
      inert={!visible || undefined}
    >
      <nav className="navbar__inner" aria-label="Main">
        <a
          href={sectionHref('home')}
          className="navbar__logo"
          aria-label="Charan Sai Yalla, back to top"
          onClick={(event) => scrollToSection(event, 'home')}
        >
          CS<span aria-hidden="true">.</span>
        </a>

        <ul className="navbar__links navbar__desktop">{renderLinks()}</ul>
        <div ref={socialRef} className="navbar__end navbar__desktop">
          {social}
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
        <ul className="navbar__menu-links">{renderLinks()}</ul>
        <div className="navbar__menu-footer">{social}</div>
      </div>
    </header>
  );
}
