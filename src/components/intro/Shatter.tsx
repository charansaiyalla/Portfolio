import { useEffect, useRef, type RefObject } from 'react';

interface ShatterProps {
  /** The loading bar, where the pieces start. */
  barRef: RefObject<HTMLDivElement | null>;
  /** id of the heading the pieces assemble into. */
  targetId: string;
  /** The real heading is showing now; hide the canvas in the same frame. */
  handedOff: boolean;
  /** Called once every piece has landed. */
  onLanded: () => void;
}

// One continuous motion per piece: it bursts off the bar and curves straight
// into its place in the name, fast at first, settling as it lands.
// Longest path: STAGGER + JITTER + FLIGHT + FLIGHT_VARIANCE + FUSE ≈ 1.16s.
const STAGGER = 80; // tiny left → right offset across the name
const JITTER = 40;
const FLIGHT = 680; // each piece's flight, plus up to FLIGHT_VARIANCE
const FLIGHT_VARIANCE = 140;
const SPREAD_X = 340; // how far the burst flings pieces before they curve home
const SPREAD_Y = 240;
// After landing, the pieces shrink away while solid letters (drawn exactly
// where the page draws them) fill in; then the page text takes over.
const FUSE = 220;
const FROM: [number, number, number] = [255, 98, 14]; // bar orange
const TO: [number, number, number] = [237, 233, 228]; // name off-white
const COLOR_STEPS = 24;

const COLORS = Array.from({ length: COLOR_STEPS }, (_, i) => {
  const t = i / (COLOR_STEPS - 1);
  const [r, g, b] = FROM.map((from, c) => Math.round(from + (TO[c] - from) * t));
  return `rgb(${r} ${g} ${b})`;
});

const easeOutCubic = (t: number) => 1 - (1 - t) ** 3;

function firstTextNode(element: HTMLElement): Text | null {
  const walker = document.createTreeWalker(element, NodeFilter.SHOW_TEXT);
  return walker.nextNode() as Text | null;
}

interface Glyph {
  char: string;
  /** Viewport position of the glyph's origin on its baseline. */
  x: number;
  y: number;
}

interface Heading {
  /** Viewport [x, y] pairs: where the pieces must land. */
  points: Float32Array;
  glyphs: Glyph[];
  font: string;
  color: string;
}

/**
 * Finds every letter of the heading exactly where the page lays it out (its
 * own box, real font, real baseline), then samples those letters on a grid
 * to get the pieces' landing spots.
 */
function measureHeading(element: HTMLElement, step: number): Heading | null {
  const rect = element.getBoundingClientRect();
  const pad = 8;
  const width = Math.ceil(rect.width) + pad * 2;
  const height = Math.ceil(rect.height) + pad * 2;
  const scratch = document.createElement('canvas');
  scratch.width = width;
  scratch.height = height;
  const ctx = scratch.getContext('2d', { willReadFrequently: true });
  const text = firstTextNode(element);
  if (!ctx || !text) return null;

  const style = getComputedStyle(element);
  const font = `${style.fontWeight} ${style.fontSize} ${style.fontFamily}`;
  ctx.font = font;
  ctx.fillStyle = '#fff';
  ctx.textBaseline = 'alphabetic';

  // The page's real baseline: a zero-size inline-block sits exactly on it.
  // (Canvas font metrics are rounded, which would put letters ~0.5px off.)
  const range = document.createRange();
  range.setStart(text, text.data.length - 1);
  range.setEnd(text, text.data.length);
  const lastBoxTop = range.getBoundingClientRect().top;
  const marker = document.createElement('span');
  marker.style.cssText = 'display:inline-block;width:0;height:0;';
  element.appendChild(marker);
  const baselineOffset = marker.getBoundingClientRect().top - lastBoxTop;
  marker.remove();

  // Each character is placed by its own layout box, so letter-spacing,
  // kerning and line wrapping match the page exactly.
  const glyphs: Glyph[] = [];
  for (let i = 0; i < text.data.length; i++) {
    const char = text.data[i];
    if (!char.trim()) continue;
    range.setStart(text, i);
    range.setEnd(text, i + 1);
    const box = range.getBoundingClientRect();
    glyphs.push({ char, x: box.left, y: box.top + baselineOffset });
    ctx.fillText(char, box.left - rect.left + pad, box.top + baselineOffset - rect.top + pad);
  }

  const { data } = ctx.getImageData(0, 0, width, height);
  const points: number[] = [];
  const half = Math.floor(step / 2);
  for (let y = 0; y < height; y += step) {
    for (let x = 0; x < width; x += step) {
      if (data[((y + half) * width + (x + half)) * 4 + 3] > 140) {
        points.push(rect.left - pad + x + step / 2, rect.top - pad + y + step / 2);
      }
    }
  }
  return { points: new Float32Array(points), glyphs, font, color: style.color };
}

/**
 * Full-screen canvas above everything: the loading bar breaks into pieces,
 * which fly to the hero heading and settle into its letters.
 */
export function Shatter({ barRef, targetId, handedOff, onLanded }: ShatterProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const landedRef = useRef(onLanded);

  useEffect(() => {
    landedRef.current = onLanded;
  }, [onLanded]);

  useEffect(() => {
    const canvas = canvasRef.current;
    let frame = 0;
    let cancelled = false;

    const run = async () => {
      if (document.fonts) await document.fonts.ready.catch(() => undefined);
      if (cancelled) return;

      const heading = document.getElementById(targetId);
      const bar = barRef.current;
      const ctx = canvas?.getContext('2d');
      if (!canvas || !ctx || !heading || !bar) {
        landedRef.current();
        return;
      }

      const fontSize = parseFloat(getComputedStyle(heading).fontSize) || 64;
      const step = Math.max(2, Math.round(fontSize / 30));
      const measured = measureHeading(heading, step);
      const targets = measured?.points ?? new Float32Array();
      const count = targets.length / 2;
      if (!measured || !count) {
        landedRef.current();
        return;
      }

      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const viewWidth = window.innerWidth;
      const viewHeight = window.innerHeight;
      canvas.width = Math.round(viewWidth * dpr);
      canvas.height = Math.round(viewHeight * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      let minX = Infinity;
      let maxX = -Infinity;
      for (let i = 0; i < count; i++) {
        minX = Math.min(minX, targets[i * 2]);
        maxX = Math.max(maxX, targets[i * 2]);
      }
      const spanX = maxX - minX || 1;

      // Each piece starts on the bar, under the part of the name it will
      // become (left of the bar → left letters), so the pieces stream across.
      const barRect = bar.getBoundingClientRect();
      const startX = new Float32Array(count);
      const startY = new Float32Array(count);
      const burstX = new Float32Array(count);
      const burstY = new Float32Array(count);
      const depart = new Float32Array(count);
      const flight = new Float32Array(count);
      let total = 0;
      for (let i = 0; i < count; i++) {
        const along = (targets[i * 2] - minX) / spanX;
        const offset = Math.min(barRect.width, Math.max(0, along * barRect.width + (Math.random() - 0.5) * 24));
        startX[i] = barRect.left + offset;
        startY[i] = barRect.top + Math.random() * barRect.height;
        burstX[i] = startX[i] + (Math.random() - 0.5) * SPREAD_X;
        burstY[i] = startY[i] + (Math.random() - 0.5) * SPREAD_Y;
        depart[i] = along * STAGGER + Math.random() * JITTER;
        flight[i] = FLIGHT + Math.random() * FLIGHT_VARIANCE;
        total = Math.max(total, depart[i] + flight[i]);
      }

      const size = Math.max(1.5, step * 0.9);
      let start = 0;

      const drawLetters = (alpha: number) => {
        ctx.globalAlpha = alpha;
        ctx.font = measured.font;
        ctx.textBaseline = 'alphabetic';
        ctx.fillStyle = measured.color;
        for (const glyph of measured.glyphs) ctx.fillText(glyph.char, glyph.x, glyph.y);
        ctx.globalAlpha = 1;
      };

      const tick = (now: number) => {
        if (!start) start = now;
        const elapsed = now - start;
        ctx.clearRect(0, 0, viewWidth, viewHeight);

        // Landed: pieces shrink into solid letters, then hand over to the page.
        if (elapsed >= total) {
          const fuse = Math.min(1, (elapsed - total) / FUSE);
          const eased = fuse * fuse * (3 - 2 * fuse);
          drawLetters(eased);
          if (fuse < 1) {
            const shrink = size * (1 - eased);
            const half = shrink / 2;
            ctx.fillStyle = COLORS[COLOR_STEPS - 1];
            for (let i = 0; i < count; i++) ctx.fillRect(targets[i * 2] - half, targets[i * 2 + 1] - half, shrink, shrink);
            frame = requestAnimationFrame(tick);
          } else {
            landedRef.current();
          }
          return;
        }
        const halfSize = size / 2;

        let lastColor = -1;
        for (let i = 0; i < count; i++) {
          // Quadratic curve: bar → burst point (pulls the path outward) → letter.
          const t = easeOutCubic(Math.min(1, Math.max(0, elapsed - depart[i]) / flight[i]));
          const u = 1 - t;
          const x = u * u * startX[i] + 2 * u * t * burstX[i] + t * t * targets[i * 2];
          const y = u * u * startY[i] + 2 * u * t * burstY[i] + t * t * targets[i * 2 + 1];
          const color = Math.round(t * (COLOR_STEPS - 1));
          if (color !== lastColor) {
            ctx.fillStyle = COLORS[color];
            lastColor = color;
          }
          ctx.fillRect(x - halfSize, y - halfSize, size, size);
        }

        frame = requestAnimationFrame(tick);
      };

      frame = requestAnimationFrame(tick);
    };

    void run();
    return () => {
      cancelled = true;
      cancelAnimationFrame(frame);
    };
  }, [barRef, targetId]);

  return <canvas ref={canvasRef} className={`shatter${handedOff ? ' shatter--handed-off' : ''}`} aria-hidden="true" />;
}
