import { useSyncExternalStore } from 'react';

/* ---------------------------------------------------------------------------
   How far a reader has got in each post, and which posts they have
   finished: kept in their own browser (localStorage), nowhere else. The
   listing marks cards "Read" or "Continue · 60%"; a post offers to continue
   where the reader left off.
   ------------------------------------------------------------------------ */

export interface PostProgress {
  /** How much of the text has been read, 0 to 1. */
  progress: number;
  /** Reached the end at least once. */
  read: boolean;
  /** When last read (ms). */
  updated: number;
}

type Progress = Record<string, PostProgress>;

const KEY = 'blog-progress';

function read(): Progress {
  try {
    const saved = JSON.parse(localStorage.getItem(KEY) ?? '{}') as unknown;
    if (!saved || typeof saved !== 'object') return {};
    const clean: Progress = {};
    for (const [slug, value] of Object.entries(saved as Record<string, Partial<PostProgress>>)) {
      const progress = Number(value?.progress);
      if (!Number.isFinite(progress)) continue;
      clean[slug] = {
        progress: Math.min(1, Math.max(0, progress)),
        read: value?.read === true,
        updated: Number(value?.updated) || 0,
      };
    }
    return clean;
  } catch {
    return {};
  }
}

let current = read();
const listeners = new Set<() => void>();
const notify = () => listeners.forEach((listener) => listener());

function subscribe(listener: () => void) {
  listeners.add(listener);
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

/** Every post's progress (for the listing). */
export function useAllProgress(): Progress {
  return useSyncExternalStore(subscribe, () => current);
}

/** The progress saved when a post was opened. */
export const savedProgress = (slug: string): PostProgress | undefined => current[slug];

/** Records how far into a post the reader is; once at the end, it is read. */
export function recordProgress(slug: string, progress: number) {
  const before = current[slug];
  const rounded = Math.round(progress * 1000) / 1000;
  const done = rounded >= 0.98;
  if (before && before.progress === rounded && before.read === (before.read || done)) return;
  current = { ...current, [slug]: { progress: rounded, read: before?.read === true || done, updated: Date.now() } };
  try {
    localStorage.setItem(KEY, JSON.stringify(current));
  } catch {
    // Storage blocked: kept for this visit only.
  }
  notify();
}

/** A post's progress worth offering to continue: started, not near either end. */
export const canContinue = (entry: PostProgress | undefined) =>
  entry !== undefined && entry.progress >= 0.05 && entry.progress < 0.95;
