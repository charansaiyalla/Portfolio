import { useEffect, useId, useRef, useState, type FocusEvent, type KeyboardEvent } from 'react';
import {
  ALIGNS,
  DEFAULT_READING,
  FOCUS,
  FONTS,
  setReading,
  SIZES,
  SPACINGS,
  THEMES,
  useReading,
  WIDTHS,
  type Reading,
} from './reading';

function ContrastIcon() {
  return (
    <svg viewBox="0 0 16 16" width="15" height="15" aria-hidden="true" focusable="false">
      <circle cx="8" cy="8" r="6" fill="none" stroke="currentColor" strokeWidth="1.5" />
      <path d="M8 2a6 6 0 0 1 0 12z" fill="currentColor" />
    </svg>
  );
}

function Chevron() {
  return (
    <svg viewBox="0 0 12 12" width="11" height="11" aria-hidden="true" focusable="false">
      <path d="m3 4.5 3 3 3-3" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

interface ChoiceProps<T extends string> {
  legend: string;
  name: string;
  options: readonly { id: T; label: string }[];
  value: T;
  onChange: (value: T) => void;
  className?: string;
  /** A line under the segments saying what the setting does. */
  hint?: string;
}

/** One setting as a row of segments: radio buttons underneath, so arrow
 *  keys move between them. */
function Choice<T extends string>({ legend, name, options, value, onChange, className, hint }: ChoiceProps<T>) {
  const hintId = useId();
  return (
    <fieldset
      className={`reading__group${className ? ` ${className}` : ''}`}
      aria-describedby={hint ? hintId : undefined}
    >
      <legend className="reading__legend">{legend}</legend>
      <div className="reading__segments">
        {options.map((option) => (
          <label key={option.id} className="reading__segment" data-option={option.id}>
            <input
              type="radio"
              name={name}
              value={option.id}
              checked={option.id === value}
              onChange={() => onChange(option.id)}
            />
            <span>{option.label}</span>
          </label>
        ))}
      </div>
      {hint && (
        <p id={hintId} className="reading__hint">
          {hint}
        </p>
      )}
    </fieldset>
  );
}

const sameAsDefault = (reading: Reading, full: boolean) =>
  full
    ? (Object.keys(DEFAULT_READING) as (keyof Reading)[]).every((key) => reading[key] === DEFAULT_READING[key])
    : reading.theme === DEFAULT_READING.theme;

/**
 * How the blogs are shown: a pill that opens a small panel. On the listing
 * ("Theme") only the theme; on a post ("Reading") also the text size, the
 * font, the line spacing, the alignment, the width of the column and focus
 * mode. Changes apply at once and are kept
 * (reading.ts). Escape, or a click anywhere else, closes it.
 */
export function ReadingMenu({ full = false, onShortcuts }: { full?: boolean; onShortcuts?: () => void }) {
  const reading = useReading();
  const [open, setOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);
  const buttonRef = useRef<HTMLButtonElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);
  const panelId = useId();
  const name = useId();
  const label = full ? 'Reading' : 'Theme';

  // Opening puts the focus on the theme in use.
  useEffect(() => {
    if (open) panelRef.current?.querySelector<HTMLInputElement>('input:checked')?.focus();
  }, [open]);

  // A press anywhere else closes it.
  useEffect(() => {
    if (!open) return;
    const onPointerDown = (event: PointerEvent) => {
      if (!rootRef.current?.contains(event.target as Node)) setOpen(false);
    };
    document.addEventListener('pointerdown', onPointerDown);
    return () => document.removeEventListener('pointerdown', onPointerDown);
  }, [open]);

  const onKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    if (event.key !== 'Escape' || !open) return;
    event.preventDefault();
    setOpen(false);
    buttonRef.current?.focus();
  };

  // Tabbing out of it closes it too.
  const onBlur = (event: FocusEvent<HTMLDivElement>) => {
    if (event.relatedTarget && !rootRef.current?.contains(event.relatedTarget as Node)) setOpen(false);
  };

  const size = Math.round(SIZES[reading.size] * 100);

  return (
    <div ref={rootRef} className="reading" data-open={open || undefined} onKeyDown={onKeyDown} onBlur={onBlur}>
      <button
        ref={buttonRef}
        type="button"
        className="blogs__filter reading__button"
        aria-expanded={open}
        aria-controls={panelId}
        aria-label={full ? 'Reading settings' : 'Theme'}
        onClick={() => setOpen((value) => !value)}
      >
        <ContrastIcon />
        <span aria-hidden="true">{label}</span>
        <span className="reading__chevron">
          <Chevron />
        </span>
      </button>

      {open && (
        <div
          ref={panelRef}
          id={panelId}
          className={`reading__panel${full ? ' reading__panel--full' : ''}`}
          role="dialog"
          aria-label={full ? 'Reading settings' : 'Theme'}
        >
          <Choice
            legend="Theme"
            name={`${name}-theme`}
            options={THEMES}
            value={reading.theme}
            onChange={(theme) => setReading({ theme })}
          />

          {full && (
            <>
              <fieldset className="reading__group">
                <legend className="reading__legend">Text size</legend>
                <div className="reading__stepper">
                  <button
                    type="button"
                    className="reading__step"
                    aria-label="Smaller text"
                    disabled={reading.size === 0}
                    onClick={() => setReading({ size: reading.size - 1 })}
                  >
                    <span className="reading__step-a reading__step-a--small">A</span>
                  </button>
                  <output className="reading__size" aria-live="polite">
                    {size}%
                  </output>
                  <button
                    type="button"
                    className="reading__step"
                    aria-label="Larger text"
                    disabled={reading.size === SIZES.length - 1}
                    onClick={() => setReading({ size: reading.size + 1 })}
                  >
                    <span className="reading__step-a">A</span>
                  </button>
                </div>
              </fieldset>

              <Choice
                legend="Font"
                name={`${name}-font`}
                options={FONTS}
                value={reading.font}
                onChange={(font) => setReading({ font })}
              />

              <Choice
                legend="Line spacing"
                name={`${name}-spacing`}
                options={SPACINGS}
                value={reading.spacing}
                onChange={(spacing) => setReading({ spacing })}
              />

              <Choice
                legend="Alignment"
                name={`${name}-align`}
                options={ALIGNS}
                value={reading.align}
                onChange={(align) => setReading({ align })}
              />

              {/* A phone's column is the screen's width already. */}
              <Choice
                legend="Width"
                name={`${name}-width`}
                options={WIDTHS}
                value={reading.width}
                onChange={(width) => setReading({ width })}
                className="reading__group--width"
              />

              <Choice
                legend="Focus mode"
                name={`${name}-focus`}
                options={FOCUS}
                value={reading.focus}
                onChange={(focus) => setReading({ focus })}
                hint="Dims everything but the paragraph you are reading."
              />
            </>
          )}

          {onShortcuts && (
            <button
              type="button"
              className="reading__shortcuts"
              onClick={() => {
                setOpen(false);
                onShortcuts();
              }}
            >
              Keyboard shortcuts <kbd>?</kbd>
            </button>
          )}

          {!sameAsDefault(reading, full) && (
            <button
              type="button"
              className="reading__reset"
              onClick={() => {
                setReading(full ? DEFAULT_READING : { theme: DEFAULT_READING.theme });
                // This button goes away: the focus moves to the theme row.
                panelRef.current?.querySelector<HTMLInputElement>('input:checked')?.focus();
              }}
            >
              Reset to default
            </button>
          )}
        </div>
      )}
    </div>
  );
}
