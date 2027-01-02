import { useEffect, useRef } from 'react';
import type { Shortcut } from './useShortcuts';

/** The list of shortcuts, in a dialog ("?", or the link in the reading menu). */
export function ShortcutsHelp({ open, onClose, shortcuts }: { open: boolean; onClose: () => void; shortcuts: Shortcut[] }) {
  const dialogRef = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog || !open) return;
    const opener = document.activeElement as HTMLElement | null;
    dialog.showModal();
    return () => {
      if (dialog.open) dialog.close();
      opener?.focus({ preventScroll: true });
    };
  }, [open]);

  return (
    <dialog
      ref={dialogRef}
      className="shortcuts"
      aria-labelledby="shortcuts-title"
      onClose={onClose}
      // A click on the dimmed page around it closes it.
      onClick={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <div className="shortcuts__head">
        <h2 id="shortcuts-title" className="shortcuts__title">
          Keyboard shortcuts
        </h2>
        <button type="button" className="shortcuts__close" aria-label="Close" onClick={onClose}>
          <svg viewBox="0 0 16 16" width="14" height="14" aria-hidden="true" focusable="false">
            <path d="m4 4 8 8M12 4l-8 8" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" />
          </svg>
        </button>
      </div>
      <dl className="shortcuts__list">
        {[...shortcuts, { keys: ['?'], label: 'Show these shortcuts', match: [], run: () => undefined }].map(
          (shortcut) => (
            <div key={shortcut.label} className="shortcuts__row">
              <dt className="shortcuts__keys">
                {shortcut.keys.map((key, index) => (
                  <span key={key}>
                    {index > 0 && <span className="shortcuts__or"> or </span>}
                    <kbd>{key}</kbd>
                  </span>
                ))}
              </dt>
              <dd className="shortcuts__label">{shortcut.label}</dd>
            </div>
          ),
        )}
      </dl>
    </dialog>
  );
}
