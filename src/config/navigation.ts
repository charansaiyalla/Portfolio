/**
 * Navbar entries, in page order. Each `id` is the id of the section it
 * scrolls to. When a section is built, give its root element the matching id
 * and its link starts working and highlighting automatically. Until then its
 * link does nothing. The logo takes visitors back to the top (`home`).
 */
export const NAV_SECTIONS = [
  { id: 'about', label: 'About' },
  { id: 'featured', label: 'Featured' },
  { id: 'projects', label: 'Projects' },
  { id: 'experience', label: 'Experience' },
  { id: 'contact', label: 'Contact' },
] as const;

/** Sections the scroll spy watches: the hero first, so nothing is highlighted at the top. */
export const SPY_SECTION_IDS = ['home', ...NAV_SECTIONS.map((section) => section.id)] as const;
