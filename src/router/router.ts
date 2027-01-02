import { useSyncExternalStore } from 'react';
import { flushSync } from 'react-dom';

/**
 * A minimal router on the browser's History API, for the few pages the site
 * has: the portfolio at "/", the blog listing at "/blogs" and one page per
 * blog at "/blogs/<slug>". Links call `navigate`; Back and Forward work as
 * usual. On Vercel, vercel.json sends every /blogs URL to index.html, so
 * those pages also load directly and survive a refresh.
 *
 * Each history entry remembers how far down its page was scrolled, so Back
 * returns to the same place (the App restores it once the page is drawn).
 *
 * Inside the blogs (the listing, the posts), changing page slides the
 * whole screen sideways, like one long horizontal scroll: deeper (a post,
 * the next part) the old page leaves to the left and the new one comes in
 * from the right; back (the listing, the previous part) the other way
 * (View Transitions, index.css). Between the blogs and the portfolio the
 * page simply changes. The next page is loaded first, so it arrives whole.
 * Without View Transitions, or with reduced motion, it simply changes.
 */

export type Route = { name: 'home' } | { name: 'blogs' } | { name: 'post'; slug: string };

/** Which way the screen slides: 'forward' moves on to the right (towards
 *  the blogs, a later part), 'back' returns to the left. */
export type SlideDirection = 'forward' | 'back';

interface EntryState {
  /** How far down the page was scrolled when it was left. */
  scrollY?: number;
}

const listeners = new Set<() => void>();

/** The page on screen. Changes only when the new page is drawn (after it
 *  has loaded), not as soon as the address changes. */
let shownPath = window.location.pathname;

/** Where the page should scroll after the next route change. */
let pendingScroll: number | 'top' | null = null;

/** Loads what a page needs before it is shown (App.tsx sets it). */
let prepare: ((pathname: string) => Promise<unknown> | void) | null = null;

/** Counts page changes, so a slower earlier one cannot land after a later. */
let changeCount = 0;

/** A page still loading after this long is shown anyway. */
const PREPARE_LIMIT = 2000;

function notify() {
  listeners.forEach((listener) => listener());
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  if (listeners.size === 1) window.addEventListener('popstate', onPopState);
  return () => {
    listeners.delete(listener);
    if (listeners.size === 0) window.removeEventListener('popstate', onPopState);
  };
}

/** How deep a page is: the portfolio, the blog listing, a post. */
function depth(pathname: string) {
  const route = parseRoute(pathname);
  return route.name === 'home' ? 0 : route.name === 'blogs' ? 1 : 2;
}

function directionBetween(from: string, to: string, same: SlideDirection): SlideDirection {
  const change = depth(to) - depth(from);
  return change > 0 ? 'forward' : change < 0 ? 'back' : same;
}

/** Slides only from one blog page to another. */
const insideBlogs = (from: string, to: string) => depth(from) > 0 && depth(to) > 0;

const canSlide = () =>
  typeof document.startViewTransition === 'function' &&
  document.visibilityState === 'visible' &&
  !window.matchMedia('(prefers-reduced-motion: reduce)').matches;

/**
 * Shows the page at the current address: once it has loaded, and sliding
 * in `direction` when `slide` is set.
 */
async function show(direction: SlideDirection, slide: boolean) {
  const change = ++changeCount;
  const pathname = window.location.pathname;
  const ready = prepare?.(pathname);
  if (ready) {
    await Promise.race([
      Promise.resolve(ready).catch(() => undefined),
      new Promise((resolve) => setTimeout(resolve, PREPARE_LIMIT)),
    ]);
  }
  // A later page change has taken over.
  if (change !== changeCount) return;

  const draw = () => {
    shownPath = window.location.pathname;
    notify();
  };
  if (!slide || !canSlide() || pathname === shownPath || !insideBlogs(shownPath, pathname)) {
    draw();
    return;
  }
  const root = document.documentElement;
  root.dataset.slide = direction;
  const transition = document.startViewTransition(() => flushSync(draw));
  transition.finished.finally(() => {
    if (change === changeCount) delete root.dataset.slide;
  });
}

function onPopState(event: PopStateEvent) {
  const state = event.state as EntryState | null;
  pendingScroll = typeof state?.scrollY === 'number' ? state.scrollY : 'top';
  // Back and Forward slide too, unless the browser already animated it (a
  // swipe back on a phone).
  const direction = directionBetween(shownPath, window.location.pathname, 'back');
  void show(direction, !event.hasUAVisualTransition);
}

/** The route for a pathname (a trailing slash is ignored). */
export function parseRoute(pathname: string): Route {
  const path = pathname.replace(/\/+$/, '') || '/';
  if (path === '/blogs') return { name: 'blogs' };
  const post = /^\/blogs\/([^/]+)$/.exec(path);
  if (post) return { name: 'post', slug: decodeURIComponent(post[1]) };
  return { name: 'home' };
}

/** Lets the App load a page's code (and a post's text) before it shows. */
export function setPagePreparer(preparer: (pathname: string) => Promise<unknown> | void): void {
  prepare = preparer;
}

/**
 * Goes to another page of the site (a path such as "/blogs" or "/#about"),
 * sliding towards it: forward for a deeper page, back for a shallower one;
 * between pages of the same depth, `direction` (forward by default).
 */
export function navigate(to: string, direction?: SlideDirection): void {
  const url = new URL(to, window.location.href);
  if (url.href === window.location.href) return;
  const from = window.location.pathname;
  // This entry keeps its scroll position, for Back.
  history.replaceState({ ...(history.state as EntryState | null), scrollY: window.scrollY }, '');
  history.pushState({} satisfies EntryState, '', url.pathname + url.search + url.hash);
  pendingScroll = url.hash ? null : 'top';
  void show(directionBetween(from, url.pathname, direction ?? 'forward'), true);
}

/**
 * Where to scroll now that a new page is drawn: the top, the place it was
 * left at (Back and Forward), or nothing (a link to a section handles it).
 * Read once.
 */
export function takePendingScroll(): number | 'top' | null {
  const scroll = pendingScroll;
  pendingScroll = null;
  return scroll;
}

const getPathname = () => shownPath;

/** The pathname of the page on screen; re-renders when it changes. */
export function usePathname(): string {
  return useSyncExternalStore(subscribe, getPathname, () => '/');
}
