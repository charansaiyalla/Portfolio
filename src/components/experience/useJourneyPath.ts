import { useEffect, type RefObject } from 'react';

/** The orange line's tip sits this far down the viewport while scrolling. */
const TIP_AT = 0.65;

interface JourneyRefs {
  /** Positioned box that holds both the SVG and the list of stops. */
  journey: RefObject<HTMLDivElement | null>;
  svg: RefObject<SVGSVGElement | null>;
  track: RefObject<SVGPathElement | null>;
  line: RefObject<SVGPathElement | null>;
  glow: RefObject<SVGFilterElement | null>;
}

/**
 * Draws the journey path and ties its orange line to scrolling.
 *
 * The path is worked out from where the markers really are (each stop's
 * `.journey__marker`), as one smooth curve: from the top, through every
 * marker, to the bottom, leaving and entering each point vertically, so the
 * stops on alternating sides make an S and stops in a column make a straight
 * line. It is rebuilt whenever the list or a stop changes size (text
 * wrapping, screen size, fonts arriving).
 *
 * While scrolling, the orange line is drawn (stroke-dashoffset) down to the
 * point of the path level with TIP_AT of the viewport, forwards and
 * backwards, once per frame at most; a stop counts as reached when the tip
 * has passed its marker (`data-reached`, which the CSS animates). Only DOM
 * attributes change, never React state, and scrolling itself is untouched.
 *
 * The journey is not over: the orange line never goes further than halfway
 * from the last stop to the first upcoming one (`data-next`), and an upcoming
 * stop is never reached. Its card still comes into view (`data-seen`) so it
 * can be read, but its marker stays grey on the dotted route.
 *
 * With reduced motion the line is drawn as far as it goes at once, and every
 * card shows.
 */
export function useJourneyPath(refs: JourneyRefs, reducedMotion: boolean) {
  useEffect(() => {
    const journey = refs.journey.current;
    const svg = refs.svg.current;
    const track = refs.track.current;
    const line = refs.line.current;
    const glow = refs.glow.current;
    if (!journey || !svg || !track || !line || !glow) return;

    const stops = [...journey.querySelectorAll<HTMLElement>('[data-stop]')];
    const markers = stops.map((stop) => stop.querySelector<HTMLElement>('.journey__marker'));
    let total = 0;
    let lengths: number[] = [];
    let heights: number[] = [];
    let markerY: number[] = [];
    /** How far the orange line may go: up to halfway to the first upcoming stop. */
    let limit = 0;
    const upcoming = stops.findIndex((stop) => stop.hasAttribute('data-next'));
    let frame = 0;

    if (!reducedMotion) journey.setAttribute('data-live', '');

    /** Length along the path at which it reaches height y (the path only ever goes down). */
    const lengthAt = (y: number) => {
      const last = heights.length - 1;
      if (last < 0 || y <= heights[0]) return 0;
      if (y >= heights[last]) return total;
      let low = 0;
      let high = last;
      while (high - low > 1) {
        const mid = (low + high) >> 1;
        if (heights[mid] < y) low = mid;
        else high = mid;
      }
      const span = heights[high] - heights[low] || 1;
      return lengths[low] + ((y - heights[low]) / span) * (lengths[high] - lengths[low]);
    };

    const update = () => {
      frame = 0;
      const tip = reducedMotion ? Infinity : window.innerHeight * TIP_AT - journey.getBoundingClientRect().top;
      line.style.setProperty('stroke-dashoffset', String(total - Math.min(lengthAt(tip), limit)));
      stops.forEach((stop, index) => {
        const seen = tip >= markerY[index];
        const reached = seen && (upcoming === -1 || index < upcoming);
        if (stop.hasAttribute('data-seen') !== seen) stop.toggleAttribute('data-seen', seen);
        if (stop.hasAttribute('data-reached') !== reached) stop.toggleAttribute('data-reached', reached);
      });
    };

    const schedule = () => {
      if (!frame) frame = requestAnimationFrame(update);
    };

    const layout = () => {
      const box = journey.getBoundingClientRect();
      const width = box.width;
      const height = box.height;
      const points = markers.map((marker) => {
        if (!marker) return { x: width / 2, y: 0 };
        const rect = marker.getBoundingClientRect();
        return { x: rect.left + rect.width / 2 - box.left, y: rect.top + rect.height / 2 - box.top };
      });
      if (points.length === 0 || width === 0) return;

      // From the top of the list through every marker, ending at the last one.
      const route = [{ x: points[0].x, y: 0 }, ...points];
      let d = `M ${route[0].x.toFixed(1)} 0`;
      for (let i = 1; i < route.length; i++) {
        const from = route[i - 1];
        const to = route[i];
        const bend = (to.y - from.y) / 2;
        d += ` C ${from.x.toFixed(1)} ${(from.y + bend).toFixed(1)} ${to.x.toFixed(1)} ${(to.y - bend).toFixed(1)} ${to.x.toFixed(1)} ${to.y.toFixed(1)}`;
      }

      svg.setAttribute('viewBox', `0 0 ${width.toFixed(1)} ${height.toFixed(1)}`);
      // The glow's area in page units: a box around a straight (zero-width)
      // line would otherwise have no room to glow in.
      glow.setAttribute('x', '-40');
      glow.setAttribute('y', '-40');
      glow.setAttribute('width', String(Math.ceil(width + 80)));
      glow.setAttribute('height', String(Math.ceil(height + 80)));
      track.setAttribute('d', d);
      line.setAttribute('d', d);

      total = line.getTotalLength();
      line.style.setProperty('stroke-dasharray', `${total} ${total}`);
      const count = Math.min(800, Math.max(40, Math.ceil(total / 6)));
      lengths = [];
      heights = [];
      for (let i = 0; i <= count; i++) {
        const at = (total * i) / count;
        lengths.push(at);
        heights.push(line.getPointAtLength(at).y);
      }
      markerY = points.map((point) => point.y);
      limit = upcoming > 0 ? lengthAt((markerY[upcoming - 1] + markerY[upcoming]) / 2) : upcoming === 0 ? 0 : total;
      update();
    };

    // The list and each stop: a card wrapping onto another line, or a marker
    // moving, without the list itself changing size, still redraws.
    const resizeObserver = new ResizeObserver(layout);
    resizeObserver.observe(journey);
    stops.forEach((stop) => resizeObserver.observe(stop));
    layout();
    if (!reducedMotion) {
      window.addEventListener('scroll', schedule, { passive: true });
      window.addEventListener('resize', schedule);
    }

    return () => {
      cancelAnimationFrame(frame);
      resizeObserver.disconnect();
      window.removeEventListener('scroll', schedule);
      window.removeEventListener('resize', schedule);
      journey.removeAttribute('data-live');
    };
  }, [refs.journey, refs.svg, refs.track, refs.line, refs.glow, reducedMotion]);
}
