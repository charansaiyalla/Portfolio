import { useEffect, useLayoutEffect, useRef, useState, type ReactNode } from 'react';
import './circular-gallery.css';

/**
 * A WebGL gallery of cards on a bending arc that loops forever. Dragging,
 * the wheel (vertical or sideways) and the arrow keys spin it, and it
 * settles on the nearest card. Clicking a card expands it into the box and
 * shows `renderPanel` beside it (below it in a narrow box); the close
 * button, Escape or a click on the empty space returns to the arc.
 *
 * Adapted from the React Bits CircularGallery: the same arc, wave, snap,
 * hover and opening motion, with the open card laid out as a project page
 * instead of a full-size image, and the wheel taken only while the whole box
 * is in view, so the page itself scrolls on as soon as the pointer leaves
 * the box (or the box is still on its way into view).
 */

export interface GalleryItem {
  /** Card picture URL; empty while it is being made (shown as a placeholder). */
  image: string;
  /** Title under the card. */
  text: string;
}

interface CircularGalleryProps {
  items: GalleryItem[];
  /** Details of the open card, shown beside it. */
  renderPanel: (index: number) => ReactNode;
  /** Name of the gallery for screen readers. */
  label: string;
  bend?: number;
  textColor?: string;
  borderRadius?: number;
  font?: string;
  scrollSpeed?: number;
  scrollEase?: number;
  itemSize?: number;
  itemAspect?: number;
  gap?: number;
  wave?: number;
  fadeEdges?: number;
  shadow?: number;
  showTitles?: boolean;
  snap?: boolean;
  intro?: boolean;
  className?: string;
}

const SEGMENTS_X = 32;
const SEGMENTS_Y = 24;
const INTRO_SECONDS = 1.4;
const WORLD_HEIGHT = 16.57;
/** Phone-narrow boxes (below this width, CSS px) show the cards smaller and
 *  closer, so the previous and next cards peek in at the sides and it is
 *  clear there are more to swipe to. Wider boxes are left as they are. */
const PEEK_BELOW = 600;
/** In a phone-narrow box: the card's largest share of the box's width, the
 *  gap between cards (a share of a card's width) and the edge fade. */
const PEEK_CARD_SHARE = 0.56;
const PEEK_GAP = 0.2;
const PEEK_FADE = 0.04;
/** The arc's half-width there, as a share of the box's width: a tighter
 *  curve than wide boxes get, so the neighbours dip and tilt, their lower
 *  inner corners showing beside the centre card. */
const PEEK_ARC = 1.1;
const STEPS: Record<string, number> = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 };

const VERTEX = `#version 300 es
in vec2 aPosition;
uniform vec2 uResolution;
uniform vec2 uCenter;
uniform vec2 uSize;
uniform float uAngle;
uniform float uPad;
uniform float uWave;
uniform float uWaveTime;
uniform float uFocal;
out vec2 vLocal;
void main() {
  vec2 local = aPosition * (uSize + 2.0 * uPad);
  vec2 unit = local / max(uSize, vec2(1.0));
  float z = uWave * (sin(unit.x * 4.0 + uWaveTime) + cos(unit.y * 2.0 + uWaveTime)) * 0.5;
  float depth = uFocal / max(uFocal - z, 1.0);
  float c = cos(uAngle);
  float s = sin(uAngle);
  vec2 turned = vec2(c * local.x - s * local.y, s * local.x + c * local.y);
  vLocal = local;
  gl_Position = vec4((uCenter + turned * depth) / (uResolution * 0.5), 0.0, 1.0);
}`;

const FRAGMENT = `#version 300 es
precision highp float;
uniform sampler2D uTexture;
uniform vec2 uResolution;
uniform vec2 uSize;
uniform float uRadius;
uniform float uImageAspect;
uniform float uReady;
uniform vec3 uPlaceholder;
uniform float uDim;
uniform float uAlpha;
uniform float uRing;
uniform vec3 uRingColor;
uniform float uRingWidth;
uniform float uRingGap;
uniform float uFade;
uniform float uShadow;
uniform float uBlur;
uniform vec2 uShadowOffset;
in vec2 vLocal;
out vec4 outColor;

float roundBox(vec2 p, vec2 b, float r) {
  vec2 q = abs(p) - b + r;
  return length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - r;
}

float smoother(float x) {
  x = clamp(x, 0.0, 1.0);
  return x * x * x * (x * (x * 6.0 - 15.0) + 10.0);
}

float edgeFade() {
  if (uFade <= 0.0) return 1.0;
  float u = gl_FragCoord.x / uResolution.x;
  return smoother(u / uFade) * smoother((1.0 - u) / uFade);
}

void main() {
  vec2 extent = uSize * 0.5;
  if (uShadow > 0.0) {
    float d = roundBox(vLocal - uShadowOffset, extent, uRadius);
    float a = uShadow * (1.0 - smoothstep(-uBlur, uBlur, d)) * uAlpha * edgeFade();
    outColor = vec4(0.0, 0.0, 0.0, a);
    return;
  }
  float d = roundBox(vLocal, extent, uRadius);
  float pixel = max(length(vec2(dFdx(d), dFdy(d))), 1e-4);
  float cover = clamp(0.5 - d / pixel, 0.0, 1.0);
  vec2 uv = vLocal / uSize + 0.5;
  float aspect = uSize.x / uSize.y;
  vec2 crop = aspect > uImageAspect ? vec2(1.0, uImageAspect / aspect) : vec2(aspect / uImageAspect, 1.0);
  vec3 image = texture(uTexture, (uv - 0.5) * crop + 0.5).rgb;
  vec3 color = mix(uPlaceholder, image, uReady) * (1.0 - uDim);
  float body = cover * mix(0.08, 1.0, uReady);
  float band = abs(d - uRingGap - uRingWidth * 0.5) - uRingWidth * 0.5;
  float ring = clamp(0.5 - band / pixel, 0.0, 1.0) * uRing;
  vec4 card = vec4(color * body, body);
  vec4 outline = vec4(uRingColor * ring, ring);
  outColor = (card + outline * (1.0 - card.a)) * uAlpha * edgeFade();
}`;

const clamp = (value: number, min: number, max: number) => Math.min(max, Math.max(min, value));
const mix = (a: number, b: number, t: number) => a + (b - a) * t;
const ease = (value: number) => value * value * (3 - 2 * value);
const wrap = (value: number, length: number) => ((value % length) + length) % length;

const fontScale = (font: string) => {
  const match = font.match(/(\d+(?:\.\d+)?)px/);
  return match?.[1] ? parseFloat(match[1]) / 30 : 1;
};

function compile(gl: WebGL2RenderingContext, type: number, source: string) {
  const shader = gl.createShader(type);
  if (!shader) return null;
  gl.shaderSource(shader, source);
  gl.compileShader(shader);
  if (gl.getShaderParameter(shader, gl.COMPILE_STATUS)) return shader;
  gl.deleteShader(shader);
  return null;
}

function link(gl: WebGL2RenderingContext) {
  const vertex = compile(gl, gl.VERTEX_SHADER, VERTEX);
  const fragment = compile(gl, gl.FRAGMENT_SHADER, FRAGMENT);
  const program = gl.createProgram();
  if (!vertex || !fragment || !program) return null;
  gl.attachShader(program, vertex);
  gl.attachShader(program, fragment);
  gl.bindAttribLocation(program, 0, 'aPosition');
  gl.linkProgram(program);
  gl.deleteShader(vertex);
  gl.deleteShader(fragment);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
    gl.deleteProgram(program);
    return null;
  }
  const uniforms: Record<string, WebGLUniformLocation | null> = {};
  const count = gl.getProgramParameter(program, gl.ACTIVE_UNIFORMS) as number;
  for (let i = 0; i < count; i++) {
    const info = gl.getActiveUniform(program, i);
    if (info) uniforms[info.name] = gl.getUniformLocation(program, info.name);
  }
  return { program, uniforms };
}

interface TextureEntry {
  texture: WebGLTexture | null;
  aspect: number;
  ready: number;
  loaded: boolean;
}

interface Card {
  slot: number;
  item: GalleryItem;
  entry: TextureEntry;
  x: number;
  y: number;
  angle: number;
  w: number;
  h: number;
  radius: number;
  alpha: number;
  dim: number;
  focus: number;
  labelAlpha: number;
  labelSize: number;
}

interface Label {
  el: HTMLSpanElement;
  slot: number | null;
  font: string;
  text: string;
}

interface Drag {
  id: number;
  x0: number;
  y0: number;
  start: number;
  moved: boolean;
  samples: { x: number; t: number }[];
  p: { x: number; y: number };
}

interface Engine {
  wake: () => void;
  open: (index: number) => void;
  focus: (index: number) => void;
  close: () => void;
  /** Moves an open card to the next (1) or previous (-1) one. */
  step: (direction: number) => void;
  /** Opens the card in the middle (or the one a spin is settling on). */
  openCentre: () => void;
}

/** True when nearly all of the element is on screen below the fixed navbar. */
function wholeInView(element: Element) {
  const rect = element.getBoundingClientRect();
  const top = parseFloat(getComputedStyle(document.documentElement).scrollPaddingTop) || 0;
  const visible = Math.min(rect.bottom, window.innerHeight) - Math.max(rect.top, top);
  return visible >= Math.min(rect.height, window.innerHeight - top) * 0.92;
}

/** An element between `from` and `stop` that can scroll further by `delta`. */
function scrollsItself(from: EventTarget | null, stop: Element, delta: number) {
  for (let node = from instanceof Element ? from : null; node && node !== stop; node = node.parentElement) {
    const { overflowY } = getComputedStyle(node);
    if ((overflowY === 'auto' || overflowY === 'scroll') && node.scrollHeight > node.clientHeight) {
      if (delta < 0 && node.scrollTop > 0) return true;
      if (delta > 0 && node.scrollTop + node.clientHeight < node.scrollHeight - 1) return true;
    }
  }
  return false;
}

export function CircularGallery({
  items,
  renderPanel,
  label,
  bend = 3,
  textColor = '#1b1b1b',
  borderRadius = 0.05,
  font = '600 30px "Inter Tight Variable", "Inter Tight", system-ui, sans-serif',
  scrollSpeed = 2,
  scrollEase = 0.05,
  itemSize = 1,
  itemAspect = 0.78,
  gap = 0.26,
  wave = 1,
  fadeEdges = 0.12,
  shadow = 0.25,
  showTitles = true,
  snap = true,
  intro = true,
  className = '',
}: CircularGalleryProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const labelsRef = useRef<HTMLDivElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);
  const buttonsRef = useRef<(HTMLButtonElement | null)[]>([]);
  const engineRef = useRef<Engine | null>(null);
  const [active, setActive] = useState(0);
  const [open, setOpen] = useState(false);
  /** No WebGL 2: the projects are listed as plain buttons instead of cards. */
  const [unsupported, setUnsupported] = useState(false);

  const settings = {
    items,
    bend,
    textColor,
    font,
    borderRadius: clamp(borderRadius, 0, 0.5),
    scrollSpeed: Math.max(0, scrollSpeed),
    scrollEase: clamp(scrollEase, 0.001, 1),
    itemSize: clamp(itemSize, 0.2, 2),
    itemAspect: clamp(itemAspect, 0.2, 5),
    gap: Math.max(0, gap),
    wave: Math.max(0, wave),
    fadeEdges: clamp(fadeEdges, 0, 0.5),
    shadow: clamp(shadow, 0, 1),
    showTitles,
    snap,
    intro,
  };
  // The engine reads the latest props each frame.
  const settingsRef = useRef(settings);
  const activeRef = useRef(active);
  useLayoutEffect(() => {
    settingsRef.current = settings;
    activeRef.current = active;
  });

  useEffect(() => {
    const container = containerRef.current;
    const canvas = canvasRef.current;
    const labelLayer = labelsRef.current;
    const panel = panelRef.current;
    const gl = canvas?.getContext('webgl2', {
      alpha: true,
      premultipliedAlpha: true,
      antialias: false,
      depth: false,
      stencil: false,
    });
    const linked = gl ? link(gl) : null;
    if (!container || !canvas || !labelLayer || !panel || !gl || !linked) {
      setUnsupported(true);
      return undefined;
    }
    const { program, uniforms: u } = linked;
    const uniform = (name: string) => u[name] ?? null;

    const vertices: number[] = [];
    for (let y = 0; y <= SEGMENTS_Y; y++) {
      for (let x = 0; x <= SEGMENTS_X; x++) vertices.push(x / SEGMENTS_X - 0.5, y / SEGMENTS_Y - 0.5);
    }
    const indices: number[] = [];
    for (let y = 0; y < SEGMENTS_Y; y++) {
      for (let x = 0; x < SEGMENTS_X; x++) {
        const a = y * (SEGMENTS_X + 1) + x;
        const b = a + 1;
        const c = a + SEGMENTS_X + 1;
        const d = c + 1;
        indices.push(a, b, d, a, d, c);
      }
    }
    const vao = gl.createVertexArray();
    gl.bindVertexArray(vao);
    const vertexBuffer = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, vertexBuffer);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(vertices), gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0);
    gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    const indexBuffer = gl.createBuffer();
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, indexBuffer);
    gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint16Array(indices), gl.STATIC_DRAW);

    const anisotropy = gl.getExtension('EXT_texture_filter_anisotropic');
    const blank = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, blank);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array([0, 0, 0, 0]));

    const probe = document.createElement('canvas').getContext('2d', { willReadFrequently: true });
    const colorCache = new Map<string, [number, number, number]>();
    const parse = (value: string) => {
      const cached = colorCache.get(value);
      if (cached) return cached;
      let rgb: [number, number, number] = [1, 1, 1];
      if (probe) {
        probe.clearRect(0, 0, 1, 1);
        probe.fillStyle = '#ffffff';
        probe.fillStyle = value;
        probe.fillRect(0, 0, 1, 1);
        const [r = 255, g = 255, b = 255] = probe.getImageData(0, 0, 1, 1).data;
        rgb = [r / 255, g / 255, b / 255];
      }
      colorCache.set(value, rgb);
      return rgb;
    };

    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const textures = new Map<string, TextureEntry>();
    const view = { width: 1, height: 1, ratio: 1 };
    const state = {
      scroll: 0,
      target: 0,
      velocity: 0,
      open: 0,
      openTarget: 0,
      intro: settingsRef.current.intro && !reduce ? 0 : 1,
      waveTime: 0,
      ring: 0,
      keyboard: false,
      hovered: null as number | null,
      hover: new Map<number, number>(),
      focus: new Map<number, number>(),
      drag: null as Drag | null,
      active: 0,
      spacing: 1,
    };
    let cards: Card[] = [];
    let pool: Label[] = [];
    let raf = 0;
    let last = 0;
    let visible = true;
    let snapTimer = 0;
    let lastItems: GalleryItem[] | null = null;
    let typing = false;
    let resizePending = false;

    const textureFor = (url: string) => {
      const existing = textures.get(url);
      if (existing) return existing;
      const entry: TextureEntry = { texture: null, aspect: 1, ready: 0, loaded: false };
      textures.set(url, entry);
      if (!url) return entry;
      const image = new Image();
      image.crossOrigin = 'anonymous';
      image.decoding = 'async';
      image.onload = () => {
        if (textures.get(url) !== entry) return;
        const texture = gl.createTexture();
        gl.bindTexture(gl.TEXTURE_2D, texture);
        gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, image);
        gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false);
        gl.generateMipmap(gl.TEXTURE_2D);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
        if (anisotropy) {
          const max = gl.getParameter(anisotropy.MAX_TEXTURE_MAX_ANISOTROPY_EXT) as number;
          gl.texParameterf(gl.TEXTURE_2D, anisotropy.TEXTURE_MAX_ANISOTROPY_EXT, Math.min(8, max));
        }
        entry.texture = texture;
        entry.aspect = image.naturalWidth / Math.max(1, image.naturalHeight);
        entry.loaded = true;
        wake();
      };
      image.src = url;
      return entry;
    };

    const prune = (list: GalleryItem[]) => {
      const keep = new Set(list.map((item) => item.image));
      textures.forEach((entry, url) => {
        if (keep.has(url)) return;
        if (entry.texture) gl.deleteTexture(entry.texture);
        textures.delete(url);
      });
    };

    const peeking = () => view.width < PEEK_BELOW;
    /** The edge fade, softer in a phone-narrow box so the peeking cards show. */
    const edgeFade = () => {
      const s = settingsRef.current;
      return peeking() ? Math.min(s.fadeEdges, PEEK_FADE) : s.fadeEdges;
    };

    const measure = () => {
      const s = settingsRef.current;
      const peek = peeking();
      const height = 0.6 * view.height * s.itemSize;
      const width = height * s.itemAspect;
      const scale = Math.min(1, (view.width * (peek ? PEEK_CARD_SHARE : 0.82)) / width);
      const gap = peek ? PEEK_GAP : s.gap;
      return { w: width * scale, h: height * scale, spacing: width * scale * (1 + gap) };
    };

    /**
     * Where the open card goes (centre-origin, y up) and the room left for
     * the details panel (CSS px from the box's edges). A wide box puts the
     * card on the left at its own shape, so nothing of it is cropped, and
     * the panel beside it; a narrow one puts a wide strip of it on top.
     */
    const openLayout = () => {
      const { width: W, height: H } = view;
      const margin = clamp(Math.min(W, H) * 0.05, 14, 32);
      if (W >= 680 && W / H >= 1.1) {
        const h = H - margin * 2;
        const w = Math.min(W * 0.4, h * settingsRef.current.itemAspect);
        const gutter = clamp(W * 0.04, 24, 56);
        return {
          frame: { x: -W / 2 + margin + w / 2, y: 0, w, h },
          // The text may run closer to the top and bottom than the card.
          panel: { top: margin * 0.5, left: margin + w + gutter, right: margin, bottom: margin * 0.5 },
        };
      }
      const h = clamp(H * 0.3, 120, 240);
      const w = W - margin * 2;
      return {
        frame: { x: 0, y: H / 2 - margin - h / 2, w, h },
        panel: { top: margin + h + 18, left: margin, right: margin, bottom: margin },
      };
    };

    const arcOf = (x: number) => {
      const s = settingsRef.current;
      if (!s.bend) return { y: 0, angle: 0 };
      const depth = (Math.abs(s.bend) * view.height) / WORLD_HEIGHT;
      const half = peeking() ? view.width * PEEK_ARC : Math.max(view.width, view.height * 1.9) / 2;
      const radius = (half * half + depth * depth) / (2 * depth);
      const reach = Math.min(Math.abs(x), half, radius * 0.999);
      const arc = radius - Math.sqrt(radius * radius - reach * reach);
      const angle = Math.sign(x) * Math.asin(reach / radius);
      return s.bend > 0 ? { y: -arc, angle: -angle } : { y: arc, angle };
    };

    const ensurePool = (spacing: number) => {
      const size = Math.ceil(view.width / Math.max(spacing, 1)) + 8;
      if (pool.length === size) return;
      labelLayer.replaceChildren();
      pool = Array.from({ length: size }, () => {
        const el = document.createElement('span');
        el.className = 'circular-gallery__label';
        el.style.opacity = '0';
        labelLayer.appendChild(el);
        return { el, slot: null, font: '', text: '' };
      });
    };

    const layout = () => {
      const s = settingsRef.current;
      const list = s.items;
      const count = list.length;
      const { w, h, spacing } = measure();
      state.spacing = spacing;
      const introEase = 1 - Math.pow(1 - state.intro, 3);
      const scroll = state.scroll + (1 - introEase) * spacing * 1.6;
      const baseLabel = h * 0.072 * fontScale(s.font);
      // Cards and their titles, together, sit on the box's centre.
      const raise = s.showTitles ? baseLabel * 0.85 : 0;
      const { frame } = openLayout();
      // The other cards slide out of the way while one is open.
      const spread = view.width * 0.35;
      const activeX = state.active * spacing - scroll;
      const first = Math.floor((scroll - view.width / 2 - spacing * 2) / spacing);
      const lastSlot = Math.ceil((scroll + view.width / 2 + spacing * 2) / spacing);
      const next: Card[] = [];
      for (let slot = first; slot <= lastSlot; slot++) {
        const item = list[wrap(slot, count)];
        if (!item) continue;
        const entry = textureFor(item.image);
        const focus = ease(state.focus.get(slot) ?? 0);
        let x = slot * spacing - scroll;
        x += Math.sign(x - activeX) * state.open * (1 - focus) * spread;
        const arc = arcOf(x);
        const order = Math.abs(slot * spacing - state.scroll) / spacing;
        const shown = ease(clamp(state.intro * 2.2 - order * 0.22, 0, 1));
        const hover = state.hover.get(slot) ?? 0;
        const lift = 1 + hover * 0.04 * (1 - focus);
        next.push({
          slot,
          item,
          entry,
          x: mix(x, frame.x, focus),
          y: mix(arc.y + raise, frame.y, focus) - (1 - shown) * h * 0.18,
          angle: arc.angle * (1 - focus),
          w: mix(w, frame.w, focus) * lift,
          h: mix(h, frame.h, focus) * lift,
          radius: s.borderRadius * Math.min(w, h),
          alpha: shown * (1 - state.open * (1 - focus)),
          dim: state.open * (1 - focus) * 0.4,
          focus,
          labelAlpha: 1 - state.open,
          labelSize: baseLabel,
        });
      }
      next.sort((a, b) => a.focus - b.focus || Math.abs(b.x) - Math.abs(a.x));
      cards = next;
      return { h, spacing };
    };

    const draw = (metrics: { h: number; spacing: number }) => {
      const s = settingsRef.current;
      const ratio = view.ratio;
      const speed = Math.min(Math.abs(state.velocity) / Math.max(metrics.spacing * 4, 1), 1);
      const wavePx = reduce ? 0 : s.wave * speed * view.height * 0.08 * ratio;
      gl.viewport(0, 0, canvas.width, canvas.height);
      gl.clearColor(0, 0, 0, 0);
      gl.clear(gl.COLOR_BUFFER_BIT);
      gl.enable(gl.BLEND);
      gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
      gl.useProgram(program);
      gl.bindVertexArray(vao);
      gl.uniform2f(uniform('uResolution'), canvas.width, canvas.height);
      gl.uniform1f(uniform('uFocal'), view.height * 1.207 * ratio);
      gl.uniform1f(uniform('uWaveTime'), state.waveTime);
      gl.uniform1f(uniform('uFade'), edgeFade() * (1 - state.open));
      gl.uniform3fv(uniform('uPlaceholder'), parse(s.textColor));
      gl.uniform3fv(uniform('uRingColor'), parse(s.textColor));
      gl.uniform1f(uniform('uRingWidth'), 2 * ratio);
      gl.uniform1f(uniform('uRingGap'), 5 * ratio);
      gl.activeTexture(gl.TEXTURE0);
      gl.uniform1i(uniform('uTexture'), 0);
      const count = SEGMENTS_X * SEGMENTS_Y * 6;
      const blur = Math.max(10, metrics.h * 0.09) * ratio;
      const place = (card: Card) => {
        gl.uniform2f(uniform('uCenter'), card.x * ratio, card.y * ratio);
        gl.uniform2f(uniform('uSize'), card.w * ratio, card.h * ratio);
        gl.uniform1f(uniform('uAngle'), card.angle);
        gl.uniform1f(uniform('uRadius'), Math.min(card.radius, card.w / 2, card.h / 2) * ratio);
        gl.uniform1f(uniform('uWave'), wavePx * (1 - card.focus));
        gl.uniform1f(uniform('uAlpha'), card.alpha);
      };
      if (s.shadow > 0) {
        gl.uniform1f(uniform('uShadow'), s.shadow);
        gl.uniform1f(uniform('uBlur'), blur);
        gl.uniform2f(uniform('uShadowOffset'), 0, -blur * 0.45);
        gl.uniform1f(uniform('uPad'), blur * 1.6);
        gl.bindTexture(gl.TEXTURE_2D, blank);
        cards.forEach((card) => {
          if (card.alpha <= 0.001) return;
          place(card);
          gl.drawElements(gl.TRIANGLES, count, gl.UNSIGNED_SHORT, 0);
        });
      }
      gl.uniform1f(uniform('uShadow'), 0);
      gl.uniform1f(uniform('uPad'), 10 * ratio);
      cards.forEach((card) => {
        if (card.alpha <= 0.001) return;
        place(card);
        const entry = card.entry;
        gl.bindTexture(gl.TEXTURE_2D, entry.texture ?? blank);
        gl.uniform1f(uniform('uImageAspect'), entry.aspect);
        gl.uniform1f(uniform('uReady'), entry.ready);
        gl.uniform1f(uniform('uDim'), card.dim);
        gl.uniform1f(uniform('uRing'), card.slot === state.active ? state.ring * (1 - card.focus) : 0);
        gl.drawElements(gl.TRIANGLES, count, gl.UNSIGNED_SHORT, 0);
      });
    };

    const placeLabels = (metrics: { spacing: number }) => {
      const s = settingsRef.current;
      ensurePool(metrics.spacing);
      const used = new Set<Label>();
      const fadeEdges = edgeFade();
      const fade = (value: number) => {
        if (fadeEdges <= 0) return 1;
        const t = clamp(value / fadeEdges, 0, 1);
        return t * t * t * (t * (t * 6 - 15) + 10);
      };
      if (s.showTitles) {
        cards.forEach((card) => {
          const entry = pool[wrap(card.slot, pool.length)];
          if (!entry || !card.item.text) return;
          used.add(entry);
          if (entry.slot !== card.slot || entry.text !== card.item.text) {
            entry.slot = card.slot;
            entry.text = card.item.text;
            entry.el.textContent = card.item.text;
          }
          if (entry.font !== s.font) {
            entry.font = s.font;
            entry.el.style.font = s.font;
          }
          const size = card.labelSize;
          const offset = card.h / 2 + size * 1.1;
          const x = card.x + Math.sin(card.angle) * offset;
          const y = card.y - Math.cos(card.angle) * offset;
          const cssX = view.width / 2 + x;
          const cssY = view.height / 2 - y;
          const edge = fade(cssX / view.width) * fade(1 - cssX / view.width);
          entry.el.style.fontSize = `${size}px`;
          entry.el.style.color = s.textColor;
          entry.el.style.transform = `translate(${cssX}px, ${cssY}px) translate(-50%, -50%) rotate(${-card.angle}rad)`;
          entry.el.style.opacity = String(card.alpha * card.labelAlpha * edge);
        });
      }
      pool.forEach((entry) => {
        if (!used.has(entry) && entry.el.style.opacity !== '0') entry.el.style.opacity = '0';
      });
    };

    const nearest = () => Math.round(state.target / Math.max(state.spacing, 1));

    const setSlot = (slot: number) => {
      const s = settingsRef.current;
      state.target = slot * state.spacing;
      if (slot !== state.active) {
        state.active = slot;
        setActive(wrap(slot, s.items.length));
      }
      wake();
    };

    const openSlot = (slot: number) => {
      setSlot(slot);
      setActive(wrap(slot, settingsRef.current.items.length));
      state.openTarget = 1;
      state.hovered = null;
      container.removeAttribute('data-pointer');
      setOpen(true);
      wake();
    };

    const close = () => {
      if (!state.openTarget) return;
      state.openTarget = 0;
      setOpen(false);
      wake();
    };

    const frame = (now: number) => {
      raf = 0;
      if (resizePending) {
        resizePending = false;
        applyResize();
      }
      if (!visible || document.hidden) return;
      const s = settingsRef.current;
      const dt = last ? clamp((now - last) / 1000, 0.0005, 0.05) : 1 / 60;
      last = now;
      if (s.items !== lastItems) {
        lastItems = s.items;
        prune(s.items);
        s.items.forEach((item) => textureFor(item.image));
      }
      const follow = reduce ? 1 : 1 - Math.pow(1 - s.scrollEase, dt * 60);
      const before = state.scroll;
      state.scroll += (state.target - state.scroll) * follow;
      if (Math.abs(state.target - state.scroll) < 0.05) state.scroll = state.target;
      const velocity = (state.scroll - before) / dt;
      state.velocity += (velocity - state.velocity) * (1 - Math.exp(-dt / 0.08));
      if (Math.abs(state.velocity) < 0.5) state.velocity = 0;
      state.waveTime += dt * 2.4;
      const openFollow = reduce ? 1 : 1 - Math.exp(-dt / 0.14);
      state.open += (state.openTarget - state.open) * openFollow;
      if (Math.abs(state.openTarget - state.open) < 0.001) state.open = state.openTarget;
      const ringGoal = state.keyboard ? 1 : 0;
      state.ring += (ringGoal - state.ring) * (1 - Math.exp(-dt / 0.1));
      if (Math.abs(ringGoal - state.ring) < 0.002) state.ring = ringGoal;
      if (state.intro < 1) state.intro = Math.min(1, state.intro + dt / INTRO_SECONDS);
      let settling = false;
      state.hover.forEach((value, slot) => {
        const goal = slot === state.hovered ? 1 : 0;
        const next = value + (goal - value) * (1 - Math.exp(-dt / 0.12));
        if (Math.abs(goal - next) < 0.002) {
          if (goal === 0) state.hover.delete(slot);
          else state.hover.set(slot, 1);
        } else {
          state.hover.set(slot, next);
          settling = true;
        }
      });
      if (state.openTarget > 0 && !state.focus.has(state.active)) state.focus.set(state.active, 0);
      state.focus.forEach((value, slot) => {
        const goal = state.openTarget > 0 && slot === state.active ? 1 : 0;
        const next = reduce ? goal : value + (goal - value) * (1 - Math.exp(-dt / 0.16));
        if (Math.abs(goal - next) < 0.001) {
          if (goal === 0) state.focus.delete(slot);
          else state.focus.set(slot, 1);
        } else {
          state.focus.set(slot, next);
          settling = true;
        }
      });
      textures.forEach((entry) => {
        if (!entry.loaded || entry.ready >= 1) return;
        entry.ready = reduce ? 1 : Math.min(1, entry.ready + dt / 0.45);
        settling = true;
      });
      const slot = nearest();
      if (slot !== state.active && !state.drag && !state.openTarget) {
        state.active = slot;
        setActive(wrap(slot, s.items.length));
      }
      const metrics = layout();
      draw(metrics);
      placeLabels(metrics);
      const moving =
        state.scroll !== state.target ||
        state.velocity !== 0 ||
        state.open !== state.openTarget ||
        state.intro < 1 ||
        (state.ring !== 0 && state.ring !== 1) ||
        settling;
      if (moving) raf = requestAnimationFrame(frame);
      else last = 0;
    };

    function wake() {
      if (!raf && visible && !document.hidden) raf = requestAnimationFrame(frame);
    }

    const applyResize = () => {
      view.width = Math.max(1, container.clientWidth);
      view.height = Math.max(1, container.clientHeight);
      view.ratio = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.max(1, Math.round(view.width * view.ratio));
      canvas.height = Math.max(1, Math.round(view.height * view.ratio));
      const before = state.spacing;
      const { spacing } = measure();
      if (before > 1 && spacing !== before) {
        state.scroll = (state.scroll / before) * spacing;
        state.target = (state.target / before) * spacing;
      }
      state.spacing = spacing;
      const { panel: room } = openLayout();
      container.style.setProperty('--panel-top', `${room.top}px`);
      container.style.setProperty('--panel-left', `${room.left}px`);
      container.style.setProperty('--panel-right', `${room.right}px`);
      container.style.setProperty('--panel-bottom', `${room.bottom}px`);
    };

    const resize = () => {
      resizePending = true;
      if (!raf) raf = requestAnimationFrame(frame);
    };

    const point = (event: PointerEvent) => {
      const rect = container.getBoundingClientRect();
      return { x: event.clientX - rect.left - rect.width / 2, y: rect.height / 2 - (event.clientY - rect.top) };
    };

    const hit = ({ x, y }: { x: number; y: number }) => {
      for (let i = cards.length - 1; i >= 0; i--) {
        const card = cards[i];
        if (!card || card.alpha < 0.05) continue;
        const dx = x - card.x;
        const dy = y - card.y;
        const c = Math.cos(-card.angle);
        const s = Math.sin(-card.angle);
        const lx = c * dx - s * dy;
        const ly = s * dx + c * dy;
        if (Math.abs(lx) <= card.w / 2 && Math.abs(ly) <= card.h / 2) return card;
      }
      return null;
    };

    const setPointer = (card: Card | null) => {
      const slot = card ? card.slot : null;
      if (slot !== state.hovered) {
        state.hovered = slot;
        if (slot !== null && !state.hover.has(slot)) state.hover.set(slot, 0);
        wake();
      }
      if (card) container.setAttribute('data-pointer', '');
      else container.removeAttribute('data-pointer');
    };

    const snapNow = () => {
      if (settingsRef.current.snap) setSlot(nearest());
    };

    /** The panel and the close button keep their own clicks. */
    const own = (event: Event) =>
      event.target instanceof Element && event.target.closest('[data-gallery-panel], [data-gallery-close]');

    const onPointerDown = (event: PointerEvent) => {
      if (event.button !== 0 || own(event)) return;
      state.drag = {
        id: event.pointerId,
        x0: event.clientX,
        y0: event.clientY,
        start: state.target,
        moved: false,
        samples: [],
        p: point(event),
      };
      wake();
    };

    const onPointerMove = (event: PointerEvent) => {
      const drag = state.drag;
      if (drag && drag.id === event.pointerId) {
        const dx = event.clientX - drag.x0;
        const dy = event.clientY - drag.y0;
        if (!drag.moved && Math.hypot(dx, dy) > 6) {
          // A vertical swipe on a touch screen scrolls the page instead;
          // an open card is not dragged at all.
          if (state.openTarget > 0 || (Math.abs(dy) > Math.abs(dx) && event.pointerType !== 'mouse')) {
            state.drag = null;
            return;
          }
          drag.moved = true;
          container.setPointerCapture(event.pointerId);
          container.setAttribute('data-dragging', '');
          setPointer(null);
        }
        if (drag.moved) {
          state.target = drag.start - dx * (settingsRef.current.scrollSpeed / 2);
          drag.samples.push({ x: event.clientX, t: performance.now() });
          if (drag.samples.length > 6) drag.samples.shift();
          wake();
        }
        return;
      }
      if (event.pointerType === 'mouse' && !state.openTarget) setPointer(own(event) ? null : hit(point(event)));
    };

    const onPointerUp = (event: PointerEvent) => {
      const drag = state.drag;
      if (!drag || drag.id !== event.pointerId) return;
      state.drag = null;
      container.removeAttribute('data-dragging');
      if (container.hasPointerCapture(event.pointerId)) container.releasePointerCapture(event.pointerId);
      if (drag.moved) {
        const samples = drag.samples;
        const a = samples[0];
        const b = samples[samples.length - 1];
        if (a && b && samples.length > 1) {
          const span = Math.max(b.t - a.t, 16);
          const speed = ((b.x - a.x) / span) * 1000;
          state.target -= speed * 0.18 * (settingsRef.current.scrollSpeed / 2);
        }
        snapNow();
        return;
      }
      if (state.openTarget > 0) {
        // A click on the empty space around the open card closes it.
        const card = hit(drag.p);
        if (!card || card.slot !== state.active) close();
        return;
      }
      const card = hit(drag.p);
      if (card) openSlot(card.slot);
    };

    const onPointerCancel = (event: PointerEvent) => {
      if (state.drag && state.drag.id === event.pointerId) {
        state.drag = null;
        container.removeAttribute('data-dragging');
        snapNow();
      }
    };

    const onPointerLeave = () => setPointer(null);

    const onWheel = (event: WheelEvent) => {
      if (event.ctrlKey) return;
      const unit = event.deltaMode === 1 ? 16 : event.deltaMode === 2 ? view.height : 1;
      const delta = Math.abs(event.deltaX) > Math.abs(event.deltaY) ? event.deltaX : event.deltaY;
      if (!delta) return;
      if (state.openTarget > 0) {
        // Open: the details scroll if they are longer than the box; the
        // page stays put either way.
        if (!scrollsItself(event.target, container, event.deltaY)) event.preventDefault();
        return;
      }
      // Still on its way into view: the page keeps scrolling.
      if (!wholeInView(container)) return;
      event.preventDefault();
      state.target += delta * unit * (settingsRef.current.scrollSpeed / 2);
      clearTimeout(snapTimer);
      snapTimer = window.setTimeout(snapNow, 140);
      wake();
    };

    const onKeyDown = (event: KeyboardEvent) => {
      const s = settingsRef.current;
      if (event.key === 'Escape' && state.openTarget > 0) {
        event.preventDefault();
        close();
        return;
      }
      if (state.openTarget > 0) {
        // Open: left and right go to the previous and next project.
        if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') {
          event.preventDefault();
          setSlot(state.active + (event.key === 'ArrowRight' ? 1 : -1));
        }
        return;
      }
      if (own(event)) return;
      const step = STEPS[event.key];
      if (step) {
        event.preventDefault();
        if (document.activeElement !== container) state.keyboard = true;
        setSlot(nearest() + step);
        buttonsRef.current[wrap(state.active, s.items.length)]?.focus({ preventScroll: true });
        return;
      }
      if (event.key === 'Home' || event.key === 'End') {
        event.preventDefault();
        const base = nearest() - wrap(nearest(), s.items.length);
        setSlot(event.key === 'Home' ? base : base + s.items.length - 1);
      }
    };

    const onFocusIn = (event: FocusEvent) => {
      if (!(event.target instanceof Element) || !event.target.closest('[data-gallery-list]')) return;
      state.keyboard = typing || event.target.matches(':focus-visible');
      wake();
    };

    const onAnyKey = (event: KeyboardEvent) => {
      if (event.key === 'Tab' || event.key.startsWith('Arrow')) typing = true;
    };

    const onAnyPointer = () => {
      typing = false;
    };

    const onFocusOut = (event: FocusEvent) => {
      if (event.relatedTarget instanceof Node && container.contains(event.relatedTarget)) return;
      state.keyboard = false;
      wake();
    };

    const onVisibility = () => {
      last = 0;
      wake();
    };

    const resizeObserver = new ResizeObserver(resize);
    resizeObserver.observe(container);
    const intersection = new IntersectionObserver((entries) => {
      visible = entries.some((entry) => entry.isIntersecting);
      if (visible) {
        last = 0;
        wake();
      }
    });
    intersection.observe(container);
    container.addEventListener('pointerdown', onPointerDown);
    container.addEventListener('pointermove', onPointerMove);
    container.addEventListener('pointerup', onPointerUp);
    container.addEventListener('pointercancel', onPointerCancel);
    container.addEventListener('pointerleave', onPointerLeave);
    container.addEventListener('wheel', onWheel, { passive: false });
    container.addEventListener('keydown', onKeyDown);
    container.addEventListener('focusin', onFocusIn);
    container.addEventListener('focusout', onFocusOut);
    document.addEventListener('visibilitychange', onVisibility);
    document.addEventListener('keydown', onAnyKey, true);
    document.addEventListener('pointerdown', onAnyPointer, true);
    lastItems = settingsRef.current.items;
    lastItems.forEach((item) => textureFor(item.image));
    resize();

    const slotFor = (index: number) => {
      const count = settingsRef.current.items.length;
      const slot = nearest();
      const base = slot - wrap(slot, count) + index;
      return [base - count, base, base + count].reduce((best, value) =>
        Math.abs(value - slot) < Math.abs(best - slot) ? value : best,
      );
    };

    engineRef.current = {
      wake,
      open: (index) => openSlot(slotFor(index)),
      focus: (index) => setSlot(slotFor(index)),
      close,
      step: (direction) => {
        if (state.openTarget > 0) setSlot(state.active + direction);
      },
      openCentre: () => openSlot(nearest()),
    };

    return () => {
      cancelAnimationFrame(raf);
      clearTimeout(snapTimer);
      engineRef.current = null;
      resizeObserver.disconnect();
      intersection.disconnect();
      container.removeEventListener('pointerdown', onPointerDown);
      container.removeEventListener('pointermove', onPointerMove);
      container.removeEventListener('pointerup', onPointerUp);
      container.removeEventListener('pointercancel', onPointerCancel);
      container.removeEventListener('pointerleave', onPointerLeave);
      container.removeEventListener('wheel', onWheel);
      container.removeEventListener('keydown', onKeyDown);
      container.removeEventListener('focusin', onFocusIn);
      container.removeEventListener('focusout', onFocusOut);
      document.removeEventListener('visibilitychange', onVisibility);
      document.removeEventListener('keydown', onAnyKey, true);
      document.removeEventListener('pointerdown', onAnyPointer, true);
      labelLayer.replaceChildren();
      textures.forEach((entry) => entry.texture && gl.deleteTexture(entry.texture));
      gl.deleteTexture(blank);
      gl.deleteProgram(program);
      gl.deleteBuffer(vertexBuffer);
      gl.deleteBuffer(indexBuffer);
      gl.deleteVertexArray(vao);
      if (!canvas.isConnected) gl.getExtension('WEBGL_lose_context')?.loseContext();
    };
  }, []);

  useEffect(() => {
    engineRef.current?.wake();
  });

  // Opening moves focus into the details; closing brings it back to the
  // card's entry in the list, if it was inside the details.
  useEffect(() => {
    const panel = panelRef.current;
    if (!panel) return;
    if (open) {
      panel.focus({ preventScroll: true });
      panel.scrollTop = 0;
    } else if (containerRef.current?.contains(document.activeElement) && document.activeElement !== containerRef.current) {
      buttonsRef.current[activeRef.current]?.focus({ preventScroll: true });
    }
    // Only when it opens or closes, not when the active card changes.
  }, [open]);

  // A new project's details start from the top.
  useEffect(() => {
    if (panelRef.current) panelRef.current.scrollTop = 0;
  }, [active]);

  const count = items.length;
  const current = items[active % count];
  const openIndex = (index: number) => {
    if (engineRef.current) engineRef.current.open(index);
    else {
      setActive(index);
      setOpen(true);
    }
  };
  const close = () => {
    if (engineRef.current) engineRef.current.close();
    else setOpen(false);
  };
  const [direction, setDirection] = useState(1);
  const step = (by: number) => {
    setDirection(by);
    if (engineRef.current) engineRef.current.step(by);
    else setActive((index) => wrap(index + by, count));
  };
  const openCentre = () => {
    if (engineRef.current) engineRef.current.openCentre();
    else setOpen(true);
  };
  const previous = items[wrap(active - 1, count)];
  const next = items[wrap(active + 1, count)];

  return (
    <div
      ref={containerRef}
      className={`circular-gallery${className ? ` ${className}` : ''}`}
      data-open={open || undefined}
      data-unsupported={unsupported || undefined}
      data-direction={direction > 0 ? 'next' : 'previous'}
      role="region"
      aria-roledescription="carousel"
      aria-label={label}
    >
      <canvas ref={canvasRef} className="circular-gallery__canvas" aria-hidden="true" />
      <div ref={labelsRef} className="circular-gallery__labels" aria-hidden="true" />

      <div
        ref={panelRef}
        className="circular-gallery__panel"
        data-gallery-panel=""
        tabIndex={-1}
        aria-hidden={!open}
        inert={!open}
      >
        {/* Keyed, so switching projects fades the new details in. */}
        <div key={active} className="circular-gallery__panel-content">
          {renderPanel(active)}
        </div>
      </div>

      {/* Where the close button appears: opens the project in the middle. */}
      <button
        type="button"
        className="circular-gallery__expand"
        data-gallery-close=""
        tabIndex={open ? -1 : 0}
        aria-hidden={open}
        aria-label={`Open ${current?.text ?? 'project'}`}
        title="Open this project"
        onClick={openCentre}
      >
        <svg width="18" height="18" viewBox="0 0 18 18" fill="none" aria-hidden="true">
          <path
            d="M10.5 3.5h4v4M14.5 3.5L10 8M7.5 14.5h-4v-4M3.5 14.5L8 10"
            stroke="currentColor"
            strokeWidth="1.7"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      </button>

      <div className="circular-gallery__controls" data-gallery-close="" aria-hidden={!open} inert={!open}>
        {count > 1 && (
          <>
            <button
              type="button"
              className="circular-gallery__control"
              aria-label={`Previous project: ${previous?.text ?? ''}`}
              onClick={() => step(-1)}
            >
              <svg width="16" height="16" viewBox="0 0 16 16" fill="none" aria-hidden="true">
                <path d="M10 3.5L5.5 8l4.5 4.5" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
            </button>
            <button
              type="button"
              className="circular-gallery__control"
              aria-label={`Next project: ${next?.text ?? ''}`}
              onClick={() => step(1)}
            >
              <svg width="16" height="16" viewBox="0 0 16 16" fill="none" aria-hidden="true">
                <path d="M6 3.5L10.5 8 6 12.5" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
            </button>
          </>
        )}
        <button type="button" className="circular-gallery__close" aria-label="Close project" onClick={close}>
          <svg width="18" height="18" viewBox="0 0 18 18" fill="none" aria-hidden="true">
            <path d="M4 4l10 10M14 4L4 14" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
          </svg>
        </button>
      </div>

      <ul className="circular-gallery__hidden" data-gallery-list="">
        {items.map((item, index) => (
          <li key={item.text}>
            <button
              type="button"
              ref={(el) => {
                buttonsRef.current[index] = el;
              }}
              tabIndex={index === active ? 0 : -1}
              aria-label={`${item.text}, ${index + 1} of ${count}. Open details`}
              aria-current={index === active ? 'true' : undefined}
              onFocus={() => engineRef.current?.focus(index)}
              onClick={() => openIndex(index)}
            >
              {item.text}
            </button>
          </li>
        ))}
      </ul>
      <div className="circular-gallery__hidden" aria-live="polite">
        {open && current ? `${current.text} opened` : ''}
      </div>
    </div>
  );
}
