import { PORTRAIT_ALPHABET, PORTRAIT_ROWS, PORTRAIT_SIZE } from './portraitData';

/**
 * renderProfile: draws the portrait as a field of glyphs on a canvas.
 *
 * The portrait is not an image. It is a grid of brightness values
 * (portraitData.ts). Each value picks a character and a phosphor-green tone.
 * When animated, every cell starts as flickering noise and settles on its
 * own schedule, driven by a smooth noise field, so the face emerges in
 * organic patches rather than as a wipe.
 */

export interface RenderOptions {
  /** CSS pixel size of the (square) canvas. */
  size: number;
  /** Play the generation; false draws the finished portrait at once. */
  animate: boolean;
  /** 0–1, how close the portrait is to finished; reaches 1 as it completes. */
  onProgress?: (progress: number) => void;
  onDone?: () => void;
}

export const RENDER_DURATION = 2000;

const GLYPHS = ' .:-=+*xsSN8@';
const TONES = 32;
const SETTLE_SHARE = 0.42; // part of the run each cell spends resolving
const FLICKER_CHANCE = 0.28; // per frame, for cells still resolving
const FONT_FAMILY = '"JetBrains Mono Variable", "JetBrains Mono", ui-monospace, monospace';

const CELL_COUNT = PORTRAIT_SIZE * PORTRAIT_SIZE;

/** Decoded brightness per cell, 0–1, row-major. */
const TARGET = (() => {
  const values = new Float32Array(CELL_COUNT);
  const top = PORTRAIT_ALPHABET.length - 1;
  PORTRAIT_ROWS.forEach((row, y) => {
    for (let x = 0; x < PORTRAIT_SIZE; x++) {
      values[y * PORTRAIT_SIZE + x] = Math.pow(PORTRAIT_ALPHABET.indexOf(row[x]) / top, 0.72);
    }
  });
  return values;
})();

function mulberry32(seed: number) {
  return () => {
    seed |= 0;
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Per-cell start times (0–1 of the run): smooth blobs plus fine jitter. */
function buildSchedule(random: () => number): Float32Array {
  const step = 12;
  const lattice = Math.ceil(PORTRAIT_SIZE / step) + 2;
  const knots = Array.from({ length: lattice * lattice }, random);
  const smooth = (t: number) => t * t * (3 - 2 * t);

  const delays = new Float32Array(CELL_COUNT);
  for (let y = 0; y < PORTRAIT_SIZE; y++) {
    for (let x = 0; x < PORTRAIT_SIZE; x++) {
      const gx = x / step;
      const gy = y / step;
      const ix = Math.floor(gx);
      const iy = Math.floor(gy);
      const fx = smooth(gx - ix);
      const fy = smooth(gy - iy);
      const k = (cx: number, cy: number) => knots[cy * lattice + cx];
      const top = k(ix, iy) + (k(ix + 1, iy) - k(ix, iy)) * fx;
      const bottom = k(ix, iy + 1) + (k(ix + 1, iy + 1) - k(ix, iy + 1)) * fx;
      const blob = top + (bottom - top) * fy;
      delays[y * PORTRAIT_SIZE + x] = (1 - SETTLE_SHARE) * (0.68 * blob + 0.32 * random());
    }
  }
  return delays;
}

function toneColor(v: number): string {
  // Deep green → phosphor → pale mint.
  const t = Math.pow(v, 0.8);
  const mix = (a: number, b: number, f: number) => Math.round(a + (b - a) * f);
  if (t < 0.6) {
    const f = t / 0.6;
    return `rgb(${mix(10, 58, f)} ${mix(40, 196, f)} ${mix(24, 116, f)})`;
  }
  const f = (t - 0.6) / 0.4;
  return `rgb(${mix(58, 176, f)} ${mix(196, 255, f)} ${mix(116, 206, f)})`;
}

/**
 * One tile per tone (glyph and colour both follow brightness), returned as
 * raw pixels so cells can be copied straight into the frame buffer.
 */
function buildAtlas(cell: number): Uint32Array | null {
  const atlas = document.createElement('canvas');
  atlas.width = cell * TONES;
  atlas.height = cell;
  const ctx = atlas.getContext('2d', { willReadFrequently: true });
  if (!ctx) return null;
  ctx.fillStyle = '#000';
  ctx.fillRect(0, 0, atlas.width, atlas.height);
  ctx.font = `700 ${Math.round(cell * 1.32)}px ${FONT_FAMILY}`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  for (let tone = 1; tone < TONES; tone++) {
    const v = tone / (TONES - 1);
    const glyph = GLYPHS[Math.max(1, Math.round(v * (GLYPHS.length - 1)))];
    ctx.fillStyle = toneColor(v);
    ctx.fillText(glyph, tone * cell + cell / 2, cell * 0.56);
  }
  return new Uint32Array(ctx.getImageData(0, 0, atlas.width, atlas.height).data.buffer);
}

const toTone = (v: number) => Math.min(TONES - 1, Math.max(0, Math.round(v * (TONES - 1))));

/** Each cell's finished tone, and how many cells are not plain background. */
const FINAL_TONE = Uint8Array.from(TARGET, toTone);
const VISIBLE_CELLS = FINAL_TONE.reduce((sum, tone) => sum + (tone > 0 ? 1 : 0), 0);

/** Starts rendering into `canvas`. Returns a function that cancels it. */
export function renderProfile(canvas: HTMLCanvasElement, options: RenderOptions): () => void {
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    options.onDone?.();
    return () => {};
  }

  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  const cell = Math.max(3, Math.ceil((options.size * dpr) / PORTRAIT_SIZE));
  const side = cell * PORTRAIT_SIZE;
  canvas.width = side;
  canvas.height = side;
  canvas.style.width = `${options.size}px`;
  canvas.style.height = `${options.size}px`;

  const atlas = buildAtlas(cell);
  if (!atlas) {
    options.onDone?.();
    return () => {};
  }

  // Cells are copied pixel by pixel into one buffer, which is pushed to the
  // canvas once per frame: far cheaper than thousands of draw calls.
  const frameImage = ctx.createImageData(side, side);
  const frame32 = new Uint32Array(frameImage.data.buffer);
  const atlasWidth = cell * TONES;
  const drawTone = (index: number, tone: number) => {
    const x0 = (index % PORTRAIT_SIZE) * cell;
    const y0 = Math.floor(index / PORTRAIT_SIZE) * cell;
    for (let row = 0; row < cell; row++) {
      let source = row * atlasWidth + tone * cell;
      let target = (y0 + row) * side + x0;
      for (let col = 0; col < cell; col++) frame32[target++] = atlas[source++];
    }
  };
  const present = () => ctx.putImageData(frameImage, 0, 0);

  for (let i = 0; i < CELL_COUNT; i++) drawTone(i, 0);

  if (!options.animate) {
    for (let i = 0; i < CELL_COUNT; i++) drawTone(i, toTone(TARGET[i]));
    present();
    options.onProgress?.(1);
    options.onDone?.();
    return () => {};
  }

  const random = mulberry32((Math.random() * 2 ** 32) >>> 0);
  const delays = buildSchedule(random);
  const noise = new Float32Array(CELL_COUNT).map(() => random() ** 2);
  const shown = new Int8Array(CELL_COUNT).fill(-1);
  const settled = new Uint8Array(CELL_COUNT);
  let settledCount = 0;
  let lastReported = -1;
  let shownProgress = 0;
  let frameRequest = 0;
  let start = 0;

  const tick = (now: number) => {
    if (!start) start = now;
    const elapsed = now - start;
    const t = elapsed / RENDER_DURATION;
    const fadeIn = Math.min(1, elapsed / 260);
    let changed = false;
    let formed = 0; // visible cells already showing their finished tone

    for (let i = 0; i < CELL_COUNT; i++) {
      if (settled[i]) continue;
      const local = (t - delays[i]) / SETTLE_SHARE;

      if (local >= 1) {
        drawTone(i, FINAL_TONE[i]);
        settled[i] = 1;
        settledCount++;
        changed = true;
        continue;
      }

      const p = Math.max(0, local);
      // Even ease, so the image keeps forming right up to the end.
      const eased = p * p * (3 - 2 * p);
      if (random() < FLICKER_CHANCE) noise[i] = random() ** 2;
      const value = noise[i] * 0.55 * fadeIn * (1 - eased) + TARGET[i] * eased;
      const tone = toTone(value);
      if (tone > 0 && tone === FINAL_TONE[i]) formed++;
      if (tone !== shown[i]) {
        shown[i] = tone;
        drawTone(i, tone);
        changed = true;
      }
    }
    if (changed) present();

    // How formed the image is: the share of visible cells (background
    // excluded) that already show their finished tone. Never goes back.
    for (let i = 0; i < CELL_COUNT; i++) if (settled[i] && FINAL_TONE[i] > 0) formed++;
    shownProgress = settledCount === CELL_COUNT ? 1 : Math.max(shownProgress, Math.min(0.99, formed / VISIBLE_CELLS));
    const progress = shownProgress;
    const percent = Math.floor(progress * 100);
    if (percent !== lastReported) {
      lastReported = percent;
      options.onProgress?.(progress);
    }

    if (settledCount < CELL_COUNT) frameRequest = requestAnimationFrame(tick);
    else options.onDone?.();
  };

  frameRequest = requestAnimationFrame(tick);
  return () => cancelAnimationFrame(frameRequest);
}

export const PORTRAIT_GRID = `${PORTRAIT_SIZE}×${PORTRAIT_SIZE}`;
export const PORTRAIT_CELLS = CELL_COUNT;
