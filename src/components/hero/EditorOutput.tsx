import { useEffect, useRef, useState } from 'react';
import { PROFILE } from '../../config/profile';
import { CODE_FILE_NAME } from './codeSample';
import { PORTRAIT_CELLS, PORTRAIT_GRID, renderProfile } from './portrait/renderProfile';

const LOG_LINES = [
  `$ run ${CODE_FILE_NAME}`,
  '→ renderProfile(charan)',
  `  decoding ${PORTRAIT_GRID} luminance grid`,
  '  building glyph atlas · 32 tones',
  `  resolving ${PORTRAIT_CELLS.toLocaleString('en-US')} cells…`,
];
// Strict order, 2s each: the log prints and clears (0–2s), then the portrait
// forms (2–4s, RENDER_DURATION) with the status counting 0–100% alongside.
const LOG_DURATION = 2000;
const LOG_CLEAR = 200; // matches the .output__log fade in hero.css
const CLEAR_START = LOG_DURATION - LOG_CLEAR;
const RENDER_START = LOG_DURATION;

// Typing: every line is typed out character by character, with a short
// pause between lines, finishing a moment before the log clears.
const TYPE_START = 100;
const TYPE_END = CLEAR_START - 160;
const LINE_PAUSE = 70;
const TOTAL_CHARS = LOG_LINES.reduce((sum, line) => sum + line.length, 0);
const CHAR_TIME = (TYPE_END - TYPE_START - LINE_PAUSE * (LOG_LINES.length - 1)) / TOTAL_CHARS;

/** How many characters of the log are typed `elapsed` ms after Run. */
function typedAt(elapsed: number): number {
  let time = elapsed - TYPE_START;
  let typed = 0;
  for (const line of LOG_LINES) {
    if (time <= 0) return typed;
    const duration = line.length * CHAR_TIME;
    if (time < duration) return typed + Math.floor(time / CHAR_TIME);
    typed += line.length;
    time -= duration + LINE_PAUSE;
  }
  return TOTAL_CHARS;
}

type Phase = 'compiling' | 'clearing' | 'rendering' | 'done';

interface EditorOutputProps {
  reducedMotion: boolean;
  onRendering: () => void;
  onDone: () => void;
}

/**
 * The program's output. Mounted fresh for every run: prints a short log,
 * then calls renderProfile() to generate the portrait on a canvas.
 */
export function EditorOutput({ reducedMotion, onRendering, onDone }: EditorOutputProps) {
  const regionRef = useRef<HTMLDivElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const callbacks = useRef({ onRendering, onDone });

  const [phase, setPhase] = useState<Phase>('compiling');
  const [typed, setTyped] = useState(reducedMotion ? TOTAL_CHARS : 0);
  const [progress, setProgress] = useState(0);
  /** Measured time renderProfile() took, in ms, once it has finished. */
  const [renderTime, setRenderTime] = useState<number | null>(null);

  useEffect(() => {
    callbacks.current = { onRendering, onDone };
  }, [onRendering, onDone]);

  // One run per mount.
  useEffect(() => {
    regionRef.current?.focus({ preventScroll: true });

    const stage = stageRef.current;
    const canvas = canvasRef.current;
    if (!stage || !canvas) return;

    let cancelRender: () => void = () => {};
    let cancelled = false;
    let typingFrame = 0;
    let finished = false;
    const timers: number[] = [];
    const measure = () => Math.floor(Math.min(stage.clientWidth, stage.clientHeight));

    const start = () => {
      if (cancelled) return;
      setPhase('rendering');
      callbacks.current.onRendering();
      const renderStart = performance.now();
      cancelRender = renderProfile(canvas, {
        size: measure(),
        animate: !reducedMotion,
        onProgress: setProgress,
        onDone: () => {
          setRenderTime(performance.now() - renderStart);
          setProgress(1);
          finished = true;
          setPhase('done');
          callbacks.current.onDone();
        },
      });
    };

    // The glyphs are drawn with the site's mono font; make sure it is ready.
    const fontReady = document.fonts
      ? document.fonts.load('700 16px "JetBrains Mono Variable"').catch(() => undefined)
      : Promise.resolve();

    if (reducedMotion) {
      void fontReady.then(start);
    } else {
      const typingStart = performance.now();
      const type = (now: number) => {
        const count = typedAt(now - typingStart);
        setTyped(count);
        if (count < TOTAL_CHARS && !cancelled) typingFrame = requestAnimationFrame(type);
      };
      typingFrame = requestAnimationFrame(type);
      timers.push(window.setTimeout(() => setPhase('clearing'), CLEAR_START));
      timers.push(window.setTimeout(() => void fontReady.then(start), RENDER_START));
    }

    // Redraw the finished portrait if the panel changes size, so it stays sharp.
    let lastSize = measure();
    const observer = new ResizeObserver(() => {
      const size = measure();
      if (finished && size !== lastSize) {
        lastSize = size;
        renderProfile(canvas, { size, animate: false });
      }
    });
    observer.observe(stage);

    return () => {
      cancelled = true;
      cancelAnimationFrame(typingFrame);
      timers.forEach((timer) => window.clearTimeout(timer));
      cancelRender();
      observer.disconnect();
    };
  }, [reducedMotion]);

  const percent = Math.floor(progress * 100);

  // The typed part of each line; lines not reached yet are not shown.
  const visibleLog: string[] = [];
  let remaining = typed;
  for (const line of LOG_LINES) {
    visibleLog.push(line.slice(0, remaining));
    if (remaining <= line.length) break;
    remaining -= line.length;
  }
  const status =
    phase === 'rendering' ? `RENDERING ${percent}%` : phase === 'done' ? 'EXECUTION SUCCESSFUL' : 'RUNNING';

  return (
    <div
      ref={regionRef}
      className="editor__view editor__view--output output"
      data-phase={phase}
      role="region"
      aria-label="Program output: profile renderer"
      tabIndex={-1}
    >
      <div className="output__bar">
        <span className="output__title">
          OUTPUT <span aria-hidden="true">/</span> PROFILE_RENDERER
        </span>
        <span className="output__status">
          <span className="output__status-dot" aria-hidden="true" />
          <span aria-hidden="true">{status}</span>
          <span className="visually-hidden" role="status">
            {phase === 'done' ? 'Execution successful.' : `Running ${CODE_FILE_NAME}`}
          </span>
        </span>
      </div>

      <div className="output__stage" ref={stageRef}>
        <canvas ref={canvasRef} className="output__canvas" role="img" aria-label={PROFILE.portraitAlt} />
        <pre className="output__log" aria-hidden="true">
          {visibleLog.map((line, index) => (
            <span key={index}>
              {line}
              {index === visibleLog.length - 1 && phase === 'compiling' && <span className="output__cursor" />}
            </span>
          ))}
        </pre>
      </div>

      {/* One fixed-height line, so the stage above never changes size. */}
      <div className="output__footer">
        {renderTime !== null ? `rendered in ${(renderTime / 1000).toFixed(2)}s` : 'executing…'}
      </div>
    </div>
  );
}
