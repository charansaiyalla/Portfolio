/**
 * Navbar entries, in page order. Each `id` is the id of the section it
 * scrolls to. Only the hero (`home`) exists so far: when a section is built,
 * give its root element the matching id and its link starts working and
 * highlighting automatically. Until then its link does nothing.
 */
export const NAV_SECTIONS = [
  { id: 'home', label: 'Home' },
  { id: 'about', label: 'About' },
  { id: 'projects', label: 'Projects' },
  { id: 'experience', label: 'Experience' },
  { id: 'contact', label: 'Contact' },
] as const;

export type NavSectionId = (typeof NAV_SECTIONS)[number]['id'];
