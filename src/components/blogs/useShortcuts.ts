import { useEffect, useLayoutEffect, useRef, useState } from 'react';

/* ---------------------------------------------------------------------------
   Keyboard shortcuts on the blog pages. Single keys, as on most reading
   sites; ignored while typing in a field, with Ctrl, Alt or Cmd held, or
   while a dialog is open. "?" lists them.
   ------------------------------------------------------------------------ */

export interface Shortcut {
  keys: string[];
  label: string;
  /** Returns false to leave the key alone after all. */
  run: () => unknown;
  /** Which key presses it answers to (KeyboardEvent.key). */
  match: string[];
}

const typing = (target: EventTarget | null) =>
  target instanceof HTMLElement &&
  (target.isContentEditable || target.matches('input, textarea, select, [role="textbox"]'));

export function useShortcuts(shortcuts: Shortcut[]) {
  const [helpOpen, setHelpOpen] = useState(false);
  const latest = useRef(shortcuts);
  useLayoutEffect(() => {
    latest.current = shortcuts;
  });

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.defaultPrevented || event.ctrlKey || event.metaKey || event.altKey || event.isComposing) return;
      if (typing(event.target) || document.querySelector('dialog[open]')) return;
      if (event.key === '?') {
        event.preventDefault();
        setHelpOpen(true);
        return;
      }
      const shortcut = latest.current.find((item) => item.match.includes(event.key));
      if (!shortcut || shortcut.run() === false) return;
      event.preventDefault();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  return { helpOpen, openHelp: () => setHelpOpen(true), closeHelp: () => setHelpOpen(false) };
}
