import type { AnchorHTMLAttributes, MouseEvent } from 'react';
import { navigate, type SlideDirection } from './router';

interface RouteLinkProps extends Omit<AnchorHTMLAttributes<HTMLAnchorElement>, 'href'> {
  /** A path on this site, such as "/blogs" or "/blogs/some-post". */
  to: string;
  /** Which way the screen slides between pages of the same depth (Previous
   *  and Next); otherwise set by where the link goes. */
  direction?: SlideDirection;
}

/**
 * A link to another page of the site. A plain click changes the page in
 * place (router.ts); a click with a modifier key or the middle button opens
 * it in a new tab, as with any link.
 */
export function RouteLink({ to, direction, onClick, ...props }: RouteLinkProps) {
  const handleClick = (event: MouseEvent<HTMLAnchorElement>) => {
    onClick?.(event);
    if (
      event.defaultPrevented ||
      event.button !== 0 ||
      event.metaKey ||
      event.ctrlKey ||
      event.shiftKey ||
      event.altKey
    )
      return;
    event.preventDefault();
    navigate(to, direction);
  };
  return <a href={to} onClick={handleClick} {...props} />;
}
