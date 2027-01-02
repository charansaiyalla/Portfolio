/**
 * Navbar entries, in page order. Each `id` is the id of the section it
 * scrolls to. When a section is built, give its root element the matching id
 * and its link starts working and highlighting automatically. Until then its
 * link does nothing. Home (and the logo) take visitors back to the top.
 */
export const NAV_SECTIONS = [
  { id: 'home', label: 'Home' },
  { id: 'about', label: 'About' },
  { id: 'projects', label: 'Projects' },
  { id: 'experience', label: 'Experience' },
  { id: 'achievements', label: 'Achievements' },
  { id: 'contact', label: 'Contact' },
] as const;

/** Pages of their own, after the sections. */
export const NAV_PAGES = [{ path: '/blogs', label: 'Blogs' }] as const;

/** Sections the scroll spy watches: all of them, Home (the hero) first. */
export const SPY_SECTION_IDS = NAV_SECTIONS.map((section) => section.id);
