/**
 * Film-grain texture, generated once on a canvas and reused as a tiled CSS
 * background. Nothing is regenerated per frame: the grain stays still.
 */

export interface GrainTextures {
  /** Neutral-grey noise tile. */
  contrast: string;
}

type Rgba = [number, number, number, number];

/** Small deterministic PRNG so the texture is identical on every visit. */
function mulberry32(seed: number) {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function createTile(size: number, seed: number, paint: (random: () => number) => Rgba): string {
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const context = canvas.getContext('2d');
  if (!context) return '';

  const random = mulberry32(seed);
  const image = context.createImageData(size, size);
  const { data } = image;
  for (let i = 0; i < data.length; i += 4) {
    const [r, g, b, a] = paint(random);
    data[i] = r;
    data[i + 1] = g;
    data[i + 2] = b;
    data[i + 3] = a;
  }
  context.putImageData(image, 0, 0);
  return canvas.toDataURL('image/png');
}

/** Roughly Gaussian grey value centred on 0.5 (neutral for overlay blending). */
function greyGrain(random: () => number, spread: number): Rgba {
  const sample = (random() + random() + random()) / 3;
  const value = Math.round(Math.min(1, Math.max(0, 0.5 + (sample - 0.5) * spread)) * 255);
  return [value, value, value, 255];
}

let cached: GrainTextures | null = null;

export function getGrainTextures(): GrainTextures {
  if (cached) return cached;
  cached = {
    contrast: createTile(256, 1931, (random) => greyGrain(random, 1.85)),
  };
  return cached;
}
