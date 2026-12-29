import { useEffect, useState } from 'react';
import type { CoverArt, CoverTheme, Project } from '../../config/projects';

/**
 * Draws each project's card picture on a canvas, in the site's editorial
 * style: its number and field along the top, its art in the middle and its
 * focus along the bottom. The art sits on the card's middle, so it stays in
 * view when the open card is cropped to a wide strip on phones.
 */

const WIDTH = 900;
/** The gallery's card shape (itemAspect 0.78). */
const HEIGHT = Math.round(WIDTH / 0.78);
const PAD = 64;
const ART = { x: PAD, y: 176, w: WIDTH - PAD * 2, h: 800 };

const SANS = '"Inter Tight Variable", "Inter Tight", system-ui, sans-serif';
const MONO = '"JetBrains Mono Variable", "JetBrains Mono", ui-monospace, monospace';

interface Palette {
  bg: string;
  ink: string;
  muted: string;
  accent: string;
  rule: string;
}

const PALETTES: Record<CoverTheme, Palette> = {
  dark: { bg: '#0d0b0a', ink: '#f2eee9', muted: '#8c847e', accent: '#ff4b0b', rule: 'rgb(255 255 255 / 0.14)' },
  accent: { bg: '#ff4b0b', ink: '#160c07', muted: 'rgb(22 12 7 / 0.66)', accent: '#160c07', rule: 'rgb(22 12 7 / 0.22)' },
  paper: { bg: '#f1ece4', ink: '#1b1b1b', muted: '#7b736c', accent: '#ff4b0b', rule: 'rgb(0 0 0 / 0.14)' },
  light: { bg: '#ffffff', ink: '#1b1b1b', muted: '#7b736c', accent: '#ff4b0b', rule: 'rgb(0 0 0 / 0.12)' },
};

type Ctx = CanvasRenderingContext2D;

function spacing(ctx: Ctx, value: string) {
  if ('letterSpacing' in ctx) (ctx as Ctx & { letterSpacing: string }).letterSpacing = value;
}

function loadImage(src: string) {
  return new Promise<HTMLImageElement>((resolve, reject) => {
    const image = new Image();
    image.decoding = 'async';
    image.onload = () => resolve(image);
    image.onerror = reject;
    image.src = src;
  });
}

function roundRect(ctx: Ctx, x: number, y: number, w: number, h: number, r: number) {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
}

/** The picture, cropped to fill the art area around `focusX`. */
async function drawImageArt(ctx: Ctx, art: Extract<CoverArt, { type: 'image' }>, palette: Palette) {
  const image = await loadImage(art.src);
  const target = ART.w / ART.h;
  const source = image.naturalWidth / image.naturalHeight;
  let sw = image.naturalWidth;
  let sh = image.naturalHeight;
  if (source > target) sw = sh * target;
  else sh = sw / target;
  const sx = (image.naturalWidth - sw) * (art.focusX ?? 0.5);
  const sy = (image.naturalHeight - sh) / 2;
  ctx.save();
  roundRect(ctx, ART.x, ART.y, ART.w, ART.h, 14);
  ctx.clip();
  ctx.drawImage(image, sx, sy, sw, sh, ART.x, ART.y, ART.w, ART.h);
  ctx.restore();
  roundRect(ctx, ART.x + 0.5, ART.y + 0.5, ART.w - 1, ART.h - 1, 14);
  ctx.strokeStyle = palette.rule;
  ctx.lineWidth = 2;
  ctx.stroke();
}

/** A small, fixed pseudo-random sequence, so the QR code is the same every time. */
function seeded(seed: number) {
  let state = seed;
  return () => {
    state = (state * 1664525 + 1013904223) % 4294967296;
    return state / 4294967296;
  };
}

function drawQr(ctx: Ctx, x: number, y: number, size: number, ink: string) {
  const modules = 21;
  const cell = size / modules;
  const random = seeded(7);
  const finder = (col: number, row: number) => col < 8 && row < 8;
  const inFinder = (col: number, row: number) =>
    finder(col, row) || finder(modules - 1 - col, row) || finder(col, modules - 1 - row);
  ctx.fillStyle = ink;
  for (let row = 0; row < modules; row++) {
    for (let col = 0; col < modules; col++) {
      if (inFinder(col, row) || random() < 0.5) continue;
      ctx.fillRect(x + col * cell, y + row * cell, cell + 0.5, cell + 0.5);
    }
  }
  for (const [col, row] of [
    [0, 0],
    [modules - 7, 0],
    [0, modules - 7],
  ] as const) {
    const fx = x + col * cell;
    const fy = y + row * cell;
    ctx.fillRect(fx, fy, cell * 7, cell * 7);
    ctx.clearRect(fx + cell, fy + cell, cell * 5, cell * 5);
    ctx.fillStyle = '#fff8f3';
    ctx.fillRect(fx + cell, fy + cell, cell * 5, cell * 5);
    ctx.fillStyle = ink;
    ctx.fillRect(fx + cell * 2, fy + cell * 2, cell * 3, cell * 3);
  }
}

/** An admission ticket with a perforated stub and a QR code. */
function drawTicketArt(ctx: Ctx, palette: Palette) {
  const w = 540;
  const h = 770;
  const x = (WIDTH - w) / 2;
  const y = ART.y + (ART.h - h) / 2;
  const stubY = y + 520;
  const paper = '#fff8f3';
  const ink = '#160c07';

  ctx.save();
  ctx.shadowColor = 'rgb(60 16 0 / 0.28)';
  ctx.shadowBlur = 40;
  ctx.shadowOffsetY = 18;
  roundRect(ctx, x, y, w, h, 22);
  ctx.fillStyle = paper;
  ctx.fill();
  ctx.restore();

  // Notches either side of the perforation, cut in the card's colour.
  ctx.fillStyle = palette.bg;
  for (const cx of [x, x + w]) {
    ctx.beginPath();
    ctx.arc(cx, stubY, 26, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.strokeStyle = 'rgb(22 12 7 / 0.28)';
  ctx.lineWidth = 3;
  ctx.setLineDash([10, 12]);
  ctx.beginPath();
  ctx.moveTo(x + 40, stubY);
  ctx.lineTo(x + w - 40, stubY);
  ctx.stroke();
  ctx.setLineDash([]);

  const left = x + 46;
  ctx.fillStyle = '#ff4b0b';
  ctx.font = `500 22px ${MONO}`;
  spacing(ctx, '0.28em');
  ctx.fillText('EVENTRA', left, y + 78);
  spacing(ctx, '-0.03em');
  ctx.fillStyle = ink;
  ctx.font = `650 96px ${SANS}`;
  ctx.fillText('ADMIT', left - 4, y + 200);
  ctx.fillText('ONE', left - 4, y + 292);

  ctx.font = `500 18px ${MONO}`;
  spacing(ctx, '0.2em');
  ['DATE', 'VENUE', 'SEAT'].forEach((label, index) => {
    const rowY = y + 372 + index * 46;
    ctx.fillStyle = 'rgb(22 12 7 / 0.5)';
    ctx.fillText(label, left, rowY);
    ctx.fillStyle = 'rgb(22 12 7 / 0.16)';
    roundRect(ctx, left + 130, rowY - 15, [210, 290, 120][index] ?? 200, 16, 8);
    ctx.fill();
  });
  spacing(ctx, '0px');

  drawQr(ctx, x + (w - 176) / 2, stubY + 37, 176, ink);
}

/** Breaks a string with no spaces into lines that fit `width`. */
function breakLines(ctx: Ctx, text: string, width: number) {
  const lines: string[] = [];
  let line = '';
  for (const char of text) {
    if (line && ctx.measureText(line + char).width > width) {
      lines.push(line);
      line = '';
    }
    line += char;
  }
  if (line) lines.push(line);
  return lines;
}

/** A long link in a box, an arrow, and the short link it becomes. */
function drawLinkArt(ctx: Ctx, art: Extract<CoverArt, { type: 'link' }>, palette: Palette) {
  const boxPad = 34;
  ctx.font = `400 30px ${MONO}`;
  const lines = breakLines(ctx, art.long, ART.w - boxPad * 2);
  const lineH = 46;
  const boxH = boxPad * 2 + lines.length * lineH - 10;
  const arrowH = 120;
  const pillH = 132;
  const total = boxH + arrowH + pillH;
  let y = ART.y + (ART.h - total) / 2;

  roundRect(ctx, ART.x, y, ART.w, boxH, 18);
  ctx.strokeStyle = palette.rule;
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.fillStyle = palette.muted;
  lines.forEach((line, index) => ctx.fillText(line, ART.x + boxPad, y + boxPad + 26 + index * lineH));
  y += boxH;

  const cx = WIDTH / 2;
  ctx.strokeStyle = palette.accent;
  ctx.lineWidth = 5;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(cx, y + 26);
  ctx.lineTo(cx, y + arrowH - 30);
  ctx.moveTo(cx - 18, y + arrowH - 48);
  ctx.lineTo(cx, y + arrowH - 28);
  ctx.lineTo(cx + 18, y + arrowH - 48);
  ctx.stroke();
  y += arrowH;

  ctx.font = `500 64px ${MONO}`;
  const textW = ctx.measureText(art.short).width;
  const pillW = Math.min(ART.w, textW + 120);
  roundRect(ctx, cx - pillW / 2, y, pillW, pillH, pillH / 2);
  ctx.fillStyle = palette.ink;
  ctx.fill();
  ctx.fillStyle = palette.bg;
  ctx.textAlign = 'center';
  ctx.fillText(art.short, cx, y + pillH / 2 + 22);
  ctx.textAlign = 'left';
}

async function drawCover(project: Project, index: number) {
  const canvas = document.createElement('canvas');
  canvas.width = WIDTH;
  canvas.height = HEIGHT;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('No 2D canvas');
  const palette = PALETTES[project.cover.theme];

  ctx.fillStyle = palette.bg;
  ctx.fillRect(0, 0, WIDTH, HEIGHT);

  // Number and field.
  ctx.textBaseline = 'alphabetic';
  ctx.fillStyle = palette.accent;
  ctx.font = `500 30px ${MONO}`;
  ctx.fillText(String(index + 1).padStart(2, '0'), PAD, 116);
  ctx.fillStyle = palette.muted;
  ctx.font = `500 22px ${MONO}`;
  spacing(ctx, '0.18em');
  ctx.textAlign = 'right';
  ctx.fillText(project.category.toUpperCase(), WIDTH - PAD, 114);
  ctx.textAlign = 'left';
  spacing(ctx, '0px');

  const { art } = project.cover;
  if (art.type === 'image') await drawImageArt(ctx, art, palette);
  else if (art.type === 'ticket') drawTicketArt(ctx, palette);
  else drawLinkArt(ctx, art, palette);

  // Focus along the bottom, under a hairline.
  ctx.fillStyle = palette.rule;
  ctx.fillRect(PAD, 1024, WIDTH - PAD * 2, 2);
  ctx.font = `500 22px ${MONO}`;
  spacing(ctx, '0.16em');
  ctx.fillStyle = palette.ink;
  ctx.fillText(project.focus.toUpperCase(), PAD, 1084);
  if (project.featured) {
    ctx.fillStyle = palette.accent;
    ctx.textAlign = 'right';
    ctx.fillText('FEATURED', WIDTH - PAD, 1084);
    ctx.textAlign = 'left';
  }
  spacing(ctx, '0px');

  const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, 'image/webp', 0.92));
  if (!blob) throw new Error('Could not encode the cover');
  return URL.createObjectURL(blob);
}

/**
 * The card picture of each project, in order: its own `image`, or one drawn
 * once the site's fonts have loaded (an empty string until then, which the
 * gallery shows as a soft placeholder).
 */
export function useProjectCovers(projects: Project[]): string[] {
  const [covers, setCovers] = useState<string[]>(() => projects.map((project) => project.image ?? ''));

  useEffect(() => {
    let alive = true;
    const made: string[] = [];
    const fonts = Promise.all([
      document.fonts.load(`650 96px ${SANS}`),
      document.fonts.load(`500 30px ${MONO}`),
    ]).catch(() => undefined);

    fonts
      .then(() =>
        Promise.all(
          projects.map(async (project, index) => {
            if (project.image) return project.image;
            try {
              const url = await drawCover(project, index);
              made.push(url);
              return url;
            } catch {
              return '';
            }
          }),
        ),
      )
      .then((urls) => {
        if (alive) setCovers(urls);
      });

    return () => {
      alive = false;
      // Give the gallery a moment to drop its textures before the files go.
      setTimeout(() => made.forEach((url) => URL.revokeObjectURL(url)), 1000);
    };
  }, [projects]);

  return covers;
}
