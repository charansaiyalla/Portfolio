import { useEffect, type RefObject } from 'react';

export interface MagnetOptions {
  /** How far from an element's centre the pull reaches, in px. */
  reach: number;
  /** Share of the pointer's offset an element follows at full pull. */
  pull: number;
  /** An inner part (selector) that leans this much further, for depth. */
  lean?: { selector: string; amount: number };
}

/** Easing towards the target each frame: lower is softer. */
const EASE = 0.16;

/**
 * Magnetic elements: within reach, each element under `containerRef` that
 * matches `selector` (or the container itself, without one) is drawn
 * towards the pointer, more strongly the nearer it is, fading smoothly to
 * nothing at the edge of its reach so it never jumps, eased frame by frame,
 * and springs back as the pointer leaves. It moves with the `translate`
 * property, which adds to any transform the element already has. Only with
 * a mouse or trackpad, and not with reduced motion. Elements marked
 * `data-hidden` are left at rest.
 */
export function useMagnetic(containerRef: RefObject<HTMLElement | null>, options: MagnetOptions, selector?: string) {
  const { reach, pull, lean } = options;
  const leanSelector = lean?.selector;
  const leanAmount = lean?.amount ?? 0;

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;
    const finePointer = window.matchMedia('(hover: hover) and (pointer: fine)');
    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
    const elements = selector ? [...container.querySelectorAll<HTMLElement>(selector)] : [container];

    const magnets = elements.map((element) => ({
      element,
      inner: leanSelector ? element.querySelector<HTMLElement | SVGElement>(leanSelector) : null,
      x: 0,
      y: 0,
      targetX: 0,
      targetY: 0,
    }));
    let frame = 0;

    const step = () => {
      let moving = false;
      for (const magnet of magnets) {
        magnet.x += (magnet.targetX - magnet.x) * EASE;
        magnet.y += (magnet.targetY - magnet.y) * EASE;
        if (Math.abs(magnet.targetX - magnet.x) < 0.05 && Math.abs(magnet.targetY - magnet.y) < 0.05) {
          magnet.x = magnet.targetX;
          magnet.y = magnet.targetY;
        } else {
          moving = true;
        }
        magnet.element.style.translate = `${magnet.x}px ${magnet.y}px`;
        if (magnet.inner) magnet.inner.style.translate = `${magnet.x * leanAmount}px ${magnet.y * leanAmount}px`;
      }
      frame = moving ? requestAnimationFrame(step) : 0;
    };
    const start = () => {
      if (!frame) frame = requestAnimationFrame(step);
    };

    const onPointerMove = (event: PointerEvent) => {
      const active = finePointer.matches && !reducedMotion.matches;
      for (const magnet of magnets) {
        let toX = 0;
        let toY = 0;
        if (active && !magnet.element.hasAttribute('data-hidden')) {
          // Its resting centre: where it is now, less the magnet's own offset.
          const box = magnet.element.getBoundingClientRect();
          const dx = event.clientX - (box.left + box.width / 2 - magnet.x);
          const dy = event.clientY - (box.top + box.height / 2 - magnet.y);
          const distance = Math.hypot(dx, dy);
          if (distance < reach) {
            const t = 1 - distance / reach;
            const strength = pull * t * t * (3 - 2 * t);
            toX = dx * strength;
            toY = dy * strength;
          }
        }
        if (toX !== magnet.targetX || toY !== magnet.targetY) {
          magnet.targetX = toX;
          magnet.targetY = toY;
          start();
        }
      }
    };
    const release = () => {
      for (const magnet of magnets) {
        magnet.targetX = 0;
        magnet.targetY = 0;
      }
      start();
    };

    window.addEventListener('pointermove', onPointerMove, { passive: true });
    document.documentElement.addEventListener('pointerleave', release);
    window.addEventListener('blur', release);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener('pointermove', onPointerMove);
      document.documentElement.removeEventListener('pointerleave', release);
      window.removeEventListener('blur', release);
      for (const magnet of magnets) {
        magnet.element.style.removeProperty('translate');
        magnet.inner?.style.removeProperty('translate');
      }
    };
  }, [containerRef, selector, reach, pull, leanSelector, leanAmount]);
}
