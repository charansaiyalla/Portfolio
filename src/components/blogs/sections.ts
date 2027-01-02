import { smoothScrollTo } from '../../utils/smoothScroll';

/** Goes to a section of a post, gliding, and puts it in the address (to
 *  share). It stops where the heading's scroll-margin says: below the
 *  navbar, and below the folded Contents bar where that shows (post.css). */
export function goToSection(id: string) {
  const heading = document.getElementById(id);
  if (!heading) return;
  const margin = parseFloat(getComputedStyle(heading).scrollMarginTop) || 0;
  smoothScrollTo(heading.getBoundingClientRect().top + window.scrollY - margin);
  history.replaceState(history.state, '', `${window.location.pathname}${window.location.search}#${id}`);
}
