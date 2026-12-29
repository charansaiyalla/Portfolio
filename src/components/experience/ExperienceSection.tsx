import { useId, useRef, type CSSProperties, type MouseEvent } from 'react';
import { EXPERIENCE, type ExperienceStop } from '../../config/experience';
import { usePrefersReducedMotion } from '../../hooks/usePrefersReducedMotion';
import { smoothScrollToElement } from '../../utils/smoothScroll';
import SpotlightCard from './SpotlightCard';
import { useJourneyPath } from './useJourneyPath';
import './experience.css';

/** The cards' surface: a warm near-black, a step up from the section's. */
const CARD_STYLE = { '--spotlight-card-surface': '#110c0a' } as CSSProperties;

/** In-page links glide like the navbar's (utils/smoothScroll). */
function glideTo(event: MouseEvent<HTMLAnchorElement>, href: string) {
  if (!href.startsWith('#')) return;
  const target = document.getElementById(href.slice(1));
  if (!target) return;
  event.preventDefault();
  smoothScrollToElement(target);
}

function StopCard({ stop }: { stop: ExperienceStop }) {
  return (
    <SpotlightCard
      className={`journey__card${stop.href ? ' journey__card--next' : ''}`}
      spotlightColor="rgba(255,75,11,.5)"
      style={CARD_STYLE}
    >
      <p className="journey__date">{stop.date}</p>
      <h3 className="journey__name">
        {stop.href ? (
          <a className="journey__link" href={stop.href} onClick={(event) => glideTo(event, stop.href!)}>
            {stop.name}
          </a>
        ) : (
          stop.name
        )}
      </h3>
      <p className="journey__role">{stop.role}</p>
      <p className="journey__line">
        {stop.line}
        {stop.href && (
          <span className="journey__arrow" aria-hidden="true">
            {' '}
            →
          </span>
        )}
      </p>
    </SpotlightCard>
  );
}

/**
 * Experience: the journey so far as a path down the page that draws itself
 * while scrolling (useJourneyPath). On wide screens the path swings between
 * cards on alternating sides; below 900px it is a straight line on the left
 * with every card to its right. Stops are an ordered list; the path is
 * decoration and hidden from screen readers. Every card is fully readable
 * without the animation: the dimmed "not reached yet" look only applies once
 * the script has taken over.
 */
export function ExperienceSection() {
  // Only letters, digits and dashes, so url(#…) can always find it.
  const glowId = `journey-glow-${useId().replace(/[^a-zA-Z0-9-]/g, '')}`;
  const journey = useRef<HTMLDivElement>(null);
  const svg = useRef<SVGSVGElement>(null);
  const track = useRef<SVGPathElement>(null);
  const line = useRef<SVGPathElement>(null);
  const glow = useRef<SVGFilterElement>(null);
  const reducedMotion = usePrefersReducedMotion();
  useJourneyPath({ journey, svg, track, line, glow }, reducedMotion);
  const [index, title] = EXPERIENCE.label.split(' / ');

  return (
    <section id="experience" className="experience" aria-labelledby="experience-heading">
      <div className="experience__inner">
        <header className="experience__header">
          <p className="experience__label">
            <span className="experience__index">{index}</span>
            <span aria-hidden="true">/</span>
            {title}
          </p>
          <h2 id="experience-heading" className="experience__heading">
            {EXPERIENCE.heading}
            <span className="experience__dot">.</span>
          </h2>
        </header>

        <div ref={journey} className="journey">
          <svg ref={svg} className="journey__path" aria-hidden="true" focusable="false" preserveAspectRatio="none">
            <defs>
              <filter ref={glow} id={glowId} filterUnits="userSpaceOnUse">
                <feGaussianBlur stdDeviation="4" result="blur" />
                <feMerge>
                  <feMergeNode in="blur" />
                  <feMergeNode in="SourceGraphic" />
                </feMerge>
              </filter>
            </defs>
            <path ref={track} className="journey__track" />
            <path ref={line} className="journey__line-path" filter={`url(#${glowId})`} />
          </svg>

          <ol className="journey__stops">
            {EXPERIENCE.stops.map((stop, i) => (
              <li
                key={`${stop.date}-${stop.name}`}
                className="journey__stop"
                data-stop=""
                data-side={i % 2 === 0 ? 'left' : 'right'}
                data-current={stop.current || undefined}
                data-next={stop.href ? '' : undefined}
              >
                <span className="journey__marker" aria-hidden="true" />
                <StopCard stop={stop} />
              </li>
            ))}
          </ol>
        </div>
      </div>
    </section>
  );
}
