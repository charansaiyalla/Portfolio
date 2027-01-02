function CheckIcon() {
  return (
    <svg viewBox="0 0 16 16" width="13" height="13" aria-hidden="true" focusable="false">
      <path d="m3.5 8.5 3 3 6-7" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

function timeLeftLabel(minutes: number, fraction: number): string {
  if (fraction >= 0.98) return 'Finished';
  const left = Math.max(0, minutes * (1 - fraction));
  return left < 1 ? 'Less than a minute left' : `${Math.ceil(left)} min left`;
}

interface Props {
  /** Shown once the text is reached. */
  visible: boolean;
  minutes: number;
  fraction: number;
}

/** A small label at the bottom of a post while reading it: the time left. */
export function ReaderDock({ visible, minutes, fraction }: Props) {
  const finished = fraction >= 0.98;
  return (
    <div className="dock" data-visible={visible || undefined} aria-hidden="true">
      <span className="dock__time" data-finished={finished || undefined}>
        {finished && <CheckIcon />}
        {timeLeftLabel(minutes, fraction)}
      </span>
    </div>
  );
}
