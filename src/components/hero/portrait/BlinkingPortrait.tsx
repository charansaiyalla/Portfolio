import { useEffect, useRef, useState, type CSSProperties } from 'react';
import portraitSrc from '../../../assets/profile/charan-artistic-portrait.webp';
import leftIris from '../../../assets/profile/eye-left-iris.webp';
import leftLid from '../../../assets/profile/eye-left-lid.webp';
import leftMask from '../../../assets/profile/eye-left-mask.png';
import rightIris from '../../../assets/profile/eye-right-iris.webp';
import rightLid from '../../../assets/profile/eye-right-lid.webp';
import rightMask from '../../../assets/profile/eye-right-mask.png';
import { usePrefersReducedMotion } from '../../../hooks/usePrefersReducedMotion';
import { PORTRAIT_EYES } from './eyes.generated';
import { useBlink } from './useBlink';
import './portrait.css';

const { width: WIDTH, height: HEIGHT } = PORTRAIT_EYES;

const EYES = [
  { key: 'left', geometry: PORTRAIT_EYES.eyes.left, iris: leftIris, lid: leftLid, mask: leftMask },
  { key: 'right', geometry: PORTRAIT_EYES.eyes.right, iris: rightIris, lid: rightLid, mask: rightMask },
] as const;

const BLINK_TRAVEL = EYES.map(({ geometry }) => geometry.blinkTravel / geometry.box.height);

const percent = (value: number, of: number) => `${((value / of) * 100).toFixed(4)}%`;

interface BlinkingPortraitProps {
  alt: string;
  /** False while the intro covers the page: no blinking yet. */
  active: boolean;
}

/**
 * The artistic portrait. It stays still; only the eyes blink, together, now
 * and then (useBlink.ts).
 *
 * The image cannot be right-clicked, dragged or long-pressed to save or copy
 * it (portrait.css too). That stops casual saving; it cannot stop
 * screenshots or the browser's developer tools.
 *
 * Layers, bottom to top: the original artwork with its irises painted out
 * (the <img>, also the accessible image), then per eye the iris and the
 * eyelid, clipped to the eye opening. The irises sit exactly where they were
 * painted; the eyelid is hidden except while blinking.
 */
export function BlinkingPortrait({ alt, active }: BlinkingPortraitProps) {
  const rootRef = useRef<HTMLDivElement>(null);
  const lidRefs = useRef<(HTMLImageElement | null)[]>([]);
  const [ready, setReady] = useState(false);
  const reducedMotion = usePrefersReducedMotion();

  // The base image has no irises of its own, so show the portrait only once
  // the base and every eye layer can be painted together.
  useEffect(() => {
    const root = rootRef.current;
    if (!root) return;
    let cancelled = false;
    const images = Array.from(root.querySelectorAll('img'));
    Promise.all(images.map((image) => image.decode().catch(() => undefined))).then(() => {
      if (!cancelled) setReady(true);
    });
    return () => {
      cancelled = true;
    };
  }, []);

  useBlink({
    portraitRef: rootRef,
    lidRefs,
    travel: BLINK_TRAVEL,
    enabled: ready && active && !reducedMotion,
  });

  return (
    <div
      ref={rootRef}
      className="portrait"
      data-ready={ready || undefined}
      // No "Save image" / "Copy image" menu and no dragging the image out.
      onContextMenu={(event) => event.preventDefault()}
      onDragStart={(event) => event.preventDefault()}
    >
      <img
        className="portrait__base"
        src={portraitSrc}
        width={WIDTH}
        height={HEIGHT}
        alt={alt}
        decoding="async"
        fetchPriority="high"
        draggable={false}
      />
      {EYES.map(({ key, geometry: { box }, iris, lid, mask }, index) => {
        const style = {
          left: percent(box.x, WIDTH),
          top: percent(box.y, HEIGHT),
          width: percent(box.width, WIDTH),
          height: percent(box.height, HEIGHT),
          '--eye-mask': `url(${mask})`,
        } as CSSProperties;
        return (
          <div key={key} className="portrait__eye" style={style} aria-hidden="true">
            <img className="portrait__iris" src={iris} alt="" draggable={false} />
            <img
              ref={(element) => {
                lidRefs.current[index] = element;
              }}
              className="portrait__lid"
              src={lid}
              alt=""
              draggable={false}
            />
          </div>
        );
      })}
    </div>
  );
}
