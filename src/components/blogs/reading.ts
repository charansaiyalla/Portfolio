import { useLayoutEffect, useSyncExternalStore } from 'react';
import { flushSync } from 'react-dom';

/* ---------------------------------------------------------------------------
   How the blogs are shown: a theme for the listing and the posts, and for
   the posts a text size, a font and a column width. Kept in the browser
   (localStorage), so they stay the same from post to post and visit to
   visit, and the same in every open tab.
   ------------------------------------------------------------------------ */

export const THEMES = [
  { id: 'auto', label: 'Auto' },
  { id: 'light', label: 'Light' },
  { id: 'sepia', label: 'Sepia' },
  { id: 'dark', label: 'Dark' },
] as const;

export const FONTS = [
  { id: 'sans', label: 'Sans' },
  { id: 'serif', label: 'Serif' },
  // Atkinson Hyperlegible: letters drawn to be told apart easily, for
  // readers with low vision or dyslexia.
  { id: 'legible', label: 'Legible' },
] as const;

export const SPACINGS = [
  { id: 'compact', label: 'Compact' },
  { id: 'normal', label: 'Normal' },
  { id: 'relaxed', label: 'Relaxed' },
] as const;

export const ALIGNS = [
  { id: 'left', label: 'Left' },
  { id: 'justify', label: 'Justified' },
] as const;

export const FOCUS = [
  { id: 'off', label: 'Off' },
  { id: 'on', label: 'On' },
] as const;

export const WIDTHS = [
  { id: 'narrow', label: 'Narrow' },
  { id: 'standard', label: 'Standard' },
  { id: 'wide', label: 'Wide' },
] as const;

/** Text sizes, as a share of the usual size. */
export const SIZES = [0.9, 1, 1.1, 1.2, 1.32] as const;
const DEFAULT_SIZE = 1;

export type ThemeId = (typeof THEMES)[number]['id'];
export type FontId = (typeof FONTS)[number]['id'];
export type WidthId = (typeof WIDTHS)[number]['id'];
export type SpacingId = (typeof SPACINGS)[number]['id'];
export type AlignId = (typeof ALIGNS)[number]['id'];
export type FocusId = (typeof FOCUS)[number]['id'];
/** What the page is drawn in: "auto" follows the device's light or dark. */
export type ShownTheme = Exclude<ThemeId, 'auto'>;

export interface Reading {
  theme: ThemeId;
  /** An index into SIZES. */
  size: number;
  font: FontId;
  width: WidthId;
  /** The space between lines. */
  spacing: SpacingId;
  align: AlignId;
  /** Focus mode: every paragraph but the one being read is dimmed. */
  focus: FocusId;
}

/** Light until the reader picks another theme ("Auto" follows the device). */
export const DEFAULT_READING: Reading = {
  theme: 'light',
  size: DEFAULT_SIZE,
  font: 'sans',
  width: 'standard',
  spacing: 'normal',
  align: 'left',
  focus: 'off',
};

// Also read by the small script in index.html, before the page is drawn.
const KEY = 'blog-reading';

const oneOf = <T extends string>(list: readonly { id: T }[], value: unknown, fallback: T): T =>
  list.some((item) => item.id === value) ? (value as T) : fallback;

function read(): Reading {
  try {
    const saved = JSON.parse(localStorage.getItem(KEY) ?? '{}') as Partial<Record<keyof Reading, unknown>>;
    const size = Number(saved.size);
    return {
      theme: oneOf(THEMES, saved.theme, DEFAULT_READING.theme),
      size: Number.isInteger(size) && size >= 0 && size < SIZES.length ? size : DEFAULT_READING.size,
      font: oneOf(FONTS, saved.font, DEFAULT_READING.font),
      width: oneOf(WIDTHS, saved.width, DEFAULT_READING.width),
      spacing: oneOf(SPACINGS, saved.spacing, DEFAULT_READING.spacing),
      align: oneOf(ALIGNS, saved.align, DEFAULT_READING.align),
      focus: oneOf(FOCUS, saved.focus, DEFAULT_READING.focus),
    };
  } catch {
    // Storage blocked, or something unreadable saved: the defaults.
    return DEFAULT_READING;
  }
}

let current = read();
const listeners = new Set<() => void>();
const notify = () => listeners.forEach((listener) => listener());

function subscribe(listener: () => void) {
  listeners.add(listener);
  // Changed in another tab.
  const onStorage = (event: StorageEvent) => {
    if (event.key !== KEY && event.key !== null) return;
    current = read();
    notify();
  };
  if (listeners.size === 1) window.addEventListener('storage', onStorage);
  return () => {
    listeners.delete(listener);
    if (listeners.size === 0) window.removeEventListener('storage', onStorage);
  };
}

export function useReading(): Reading {
  return useSyncExternalStore(subscribe, () => current);
}

export function setReading(change: Partial<Reading>) {
  const next = { ...current, ...change };
  const themeChanged = next.theme !== current.theme;
  const apply = () => {
    current = next;
    // Drawn at once, so a fade (below) captures the new look.
    flushSync(notify);
  };
  try {
    localStorage.setItem(KEY, JSON.stringify(next));
  } catch {
    // Not saved (storage blocked); still applied for this visit.
  }
  // A new theme fades in over the old one, where the browser can.
  if (themeChanged && canFade()) {
    document.documentElement.dataset.themeFade = '';
    const transition = document.startViewTransition(apply);
    void transition.finished.finally(() => delete document.documentElement.dataset.themeFade);
  } else {
    apply();
  }
}

const canFade = () =>
  typeof document.startViewTransition === 'function' &&
  document.visibilityState === 'visible' &&
  !window.matchMedia('(prefers-reduced-motion: reduce)').matches;

/* ---- The device's light or dark, for "Auto" ------------------------------ */

const darkQuery = () => window.matchMedia('(prefers-color-scheme: dark)');

function subscribeDevice(listener: () => void) {
  const query = darkQuery();
  query.addEventListener('change', listener);
  return () => query.removeEventListener('change', listener);
}

function useDeviceDark() {
  return useSyncExternalStore(subscribeDevice, () => darkQuery().matches);
}

/** The order the Blogs page's theme button steps through. */
const TOGGLE_ORDER: readonly ShownTheme[] = ['light', 'sepia', 'dark'];

/** The theme after the one showing: Light → Sepia → Dark → Light. */
export const nextTheme = (shown: ShownTheme): ShownTheme =>
  TOGGLE_ORDER[(TOGGLE_ORDER.indexOf(shown) + 1) % TOGGLE_ORDER.length];

/** The theme the blog pages are drawn in, with "Auto" worked out. */
export function useShownTheme(): ShownTheme {
  const { theme } = useReading();
  const deviceDark = useDeviceDark();
  return theme === 'auto' ? (deviceDark ? 'dark' : 'light') : theme;
}

/**
 * While a blog page is open, the whole document takes its theme: the
 * background past the page's ends, behind a page while it loads, and the
 * browser's own controls. Put back when leaving the blogs.
 */
export function useDocumentTheme(theme: ShownTheme) {
  useLayoutEffect(() => {
    const root = document.documentElement;
    root.dataset.blogTheme = theme;
    return () => {
      delete root.dataset.blogTheme;
    };
  }, [theme]);
}
