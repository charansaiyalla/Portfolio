import type { CSSProperties } from 'react';

/**
 * Text set letter by letter, each letter an inline block with its index in
 * `--i` (for staggered animation). The intro's name and the homepage's name
 * bar both use it, so the intro's name, which lands on the bar, is laid out
 * exactly like the bar's: same letters, same spacing, no shift at the
 * hand-over. Spaces stay plain text so the words keep their gaps.
 */
export function Letters({ text, className }: { text: string; className: string }) {
  return [...text].map((char, index) =>
    char === ' ' ? (
      ' '
    ) : (
      // The text never changes order: the index is a stable key.
      <span key={index} className={className} style={{ '--i': index } as CSSProperties}>
        {char}
      </span>
    ),
  );
}
