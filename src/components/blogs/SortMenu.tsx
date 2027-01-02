import { useEffect, useId, useRef, useState, type KeyboardEvent } from 'react';
import { SORTS, type SortId } from './posts';

function Chevron() {
  return (
    <svg viewBox="0 0 12 12" width="11" height="11" aria-hidden="true" focusable="false">
      <path d="m3 4.5 3 3 3-3" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

function Check() {
  return (
    <svg viewBox="0 0 16 16" width="14" height="14" aria-hidden="true" focusable="false">
      <path d="m3.5 8.5 3 3 6-7" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

interface SortMenuProps {
  value: SortId;
  onChange: (value: SortId) => void;
}

/**
 * The order of the blogs: one pill ("Sort: Series order") that opens a
 * small menu of orders. Arrow keys move through it, Enter or Space picks,
 * Escape (or a click anywhere else) closes it.
 */
export function SortMenu({ value, onChange }: SortMenuProps) {
  const [open, setOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);
  const buttonRef = useRef<HTMLButtonElement>(null);
  const itemRefs = useRef<(HTMLButtonElement | null)[]>([]);
  const menuId = useId();
  const current = SORTS.find((sort) => sort.id === value) ?? SORTS[0];

  const focusItem = (index: number) => {
    const count = SORTS.length;
    itemRefs.current[((index % count) + count) % count]?.focus();
  };

  const close = (restoreFocus: boolean) => {
    setOpen(false);
    if (restoreFocus) buttonRef.current?.focus();
  };

  // Opening puts the focus on the order in use.
  useEffect(() => {
    if (open) focusItem(SORTS.findIndex((sort) => sort.id === value));
  }, [open, value]);

  // A press anywhere else closes it.
  useEffect(() => {
    if (!open) return;
    const onPointerDown = (event: PointerEvent) => {
      if (!rootRef.current?.contains(event.target as Node)) setOpen(false);
    };
    document.addEventListener('pointerdown', onPointerDown);
    return () => document.removeEventListener('pointerdown', onPointerDown);
  }, [open]);

  const onButtonKeyDown = (event: KeyboardEvent<HTMLButtonElement>) => {
    if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
      event.preventDefault();
      setOpen(true);
    }
  };

  const onMenuKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    const index = itemRefs.current.indexOf(document.activeElement as HTMLButtonElement);
    if (event.key === 'ArrowDown') focusItem(index + 1);
    else if (event.key === 'ArrowUp') focusItem(index - 1);
    else if (event.key === 'Home') focusItem(0);
    else if (event.key === 'End') focusItem(SORTS.length - 1);
    else if (event.key === 'Escape') close(true);
    else if (event.key === 'Tab') {
      setOpen(false);
      return;
    } else return;
    event.preventDefault();
  };

  return (
    <div ref={rootRef} className="blogs__sort" data-open={open || undefined}>
      <button
        ref={buttonRef}
        type="button"
        className="blogs__filter blogs__sort-button"
        aria-haspopup="menu"
        aria-expanded={open}
        aria-controls={menuId}
        onClick={() => setOpen((value) => !value)}
        onKeyDown={onButtonKeyDown}
      >
        <span className="blogs__sort-label">Sort:</span> {current.label}
        <span className="blogs__sort-chevron">
          <Chevron />
        </span>
      </button>
      {open && (
        <div id={menuId} className="blogs__sort-menu" role="menu" aria-label="Sort blogs" onKeyDown={onMenuKeyDown}>
          {SORTS.map((sort, index) => (
            <button
              key={sort.id}
              ref={(element) => {
                itemRefs.current[index] = element;
              }}
              type="button"
              role="menuitemradio"
              aria-checked={sort.id === value}
              tabIndex={-1}
              className="blogs__sort-option"
              onClick={() => {
                onChange(sort.id);
                close(true);
              }}
            >
              <span>{sort.label}</span>
              {sort.id === value && <Check />}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
