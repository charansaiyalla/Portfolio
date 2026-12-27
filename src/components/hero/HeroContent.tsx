import type { CSSProperties, MouseEvent } from 'react';
import { LINKS, PROFILE } from '../../config/profile';
import { useFileAvailable } from '../../hooks/useFileAvailable';
import { usePrefersReducedMotion } from '../../hooks/usePrefersReducedMotion';

/** Stagger position for the entrance animation. */
const revealOrder = (order: number) => ({ '--reveal-order': order }) as CSSProperties;

function GitHubIcon() {
  return (
    <svg viewBox="0 0 16 16" width="16" height="16" aria-hidden="true" focusable="false">
      <path
        fill="currentColor"
        d="M8 0C3.58 0 0 3.58 0 8c0 3.54 2.29 6.53 5.47 7.59.4.07.55-.17.55-.38 0-.19-.01-.82-.01-1.49-2.01.37-2.53-.49-2.69-.94-.09-.23-.48-.94-.82-1.13-.28-.15-.68-.52-.01-.53.63-.01 1.08.58 1.23.82.72 1.21 1.87.87 2.33.66.07-.52.28-.87.51-1.07-1.78-.2-3.64-.89-3.64-3.95 0-.87.31-1.59.82-2.15-.08-.2-.36-1.02.08-2.12 0 0 .67-.21 2.2.82.64-.18 1.32-.27 2-.27.68 0 1.36.09 2 .27 1.53-1.04 2.2-.82 2.2-.82.44 1.1.16 1.92.08 2.12.51.56.82 1.27.82 2.15 0 3.07-1.87 3.75-3.65 3.95.29.25.54.73.54 1.48 0 1.07-.01 1.93-.01 2.2 0 .21.15.46.55.38A8.013 8.013 0 0016 8c0-4.42-3.58-8-8-8z"
      />
    </svg>
  );
}

function LinkedInIcon() {
  return (
    <svg viewBox="0 0 16 16" width="16" height="16" aria-hidden="true" focusable="false">
      <path
        fill="currentColor"
        d="M13.63 13.63h-2.37V9.92c0-.89-.02-2.03-1.24-2.03-1.24 0-1.43.97-1.43 1.97v3.77H6.22V6h2.27v1.04h.03c.32-.6 1.09-1.24 2.25-1.24 2.4 0 2.85 1.58 2.85 3.64v4.19zM3.54 4.96a1.37 1.37 0 110-2.75 1.37 1.37 0 010 2.75zM4.73 13.63H2.35V6h2.38v7.63zM14.82 0H1.18C.53 0 0 .52 0 1.15v13.7C0 15.48.53 16 1.18 16h13.64c.65 0 1.18-.52 1.18-1.15V1.15C16 .52 15.47 0 14.82 0z"
      />
    </svg>
  );
}

/** Left column: who I am, what I focus on, and where to go next. */
interface HeroContentProps {
  /** False while the intro's pieces are still flying in to form the name. */
  nameVisible: boolean;
}

export function HeroContent({ nameVisible }: HeroContentProps) {
  const reducedMotion = usePrefersReducedMotion();
  const resumeStatus = useFileAvailable(LINKS.resume, 'application/pdf');
  const resumeReady = resumeStatus === 'available';

  const viewProjects = (event: MouseEvent<HTMLAnchorElement>) => {
    event.preventDefault();
    // No-op until a section with this id exists.
    document
      .getElementById(LINKS.projectsSectionId)
      ?.scrollIntoView({ behavior: reducedMotion ? 'auto' : 'smooth', block: 'start' });
  };

  const blockMissingResume = (event: MouseEvent<HTMLAnchorElement>) => {
    if (!resumeReady) event.preventDefault();
  };

  return (
    <div className="hero-content">
      <p className="hero-content__eyebrow hero-reveal" style={revealOrder(0)}>
        {PROFILE.eyebrow}
      </p>

      <h1 id="hero-name" className={`hero-content__name${nameVisible ? '' : ' hero-content__name--waiting'}`}>
        {PROFILE.name}
      </h1>

      <p className="hero-content__title hero-reveal" style={revealOrder(2)}>
        <span className="hero-content__title-mark" aria-hidden="true">
          //
        </span>
        {PROFILE.title}
      </p>

      <p className="hero-content__description hero-reveal" style={revealOrder(3)}>
        {PROFILE.description}
      </p>

      <div className="hero-content__stack hero-reveal" style={revealOrder(4)}>
        <h2 className="hero-content__label">Tech Stack</h2>
        <ul className="hero-content__skills">
          {PROFILE.specialization.map((skill) => (
            <li key={skill} className="hero-content__skill">
              {skill}
            </li>
          ))}
        </ul>
      </div>

      <div className="hero-content__actions hero-reveal" style={revealOrder(5)}>
        <a
          className="hero-button hero-button--primary"
          href={`#${LINKS.projectsSectionId}`}
          onClick={viewProjects}
          aria-label="View projects"
        >
          View Projects
          <svg viewBox="0 0 16 16" width="14" height="14" aria-hidden="true" focusable="false">
            <path d="M3 8h9M8.5 4.5 12 8l-3.5 3.5" fill="none" stroke="currentColor" strokeWidth="1.6" />
          </svg>
        </a>
        <a
          className="hero-button hero-button--secondary"
          href={resumeReady ? LINKS.resume : undefined}
          download={resumeReady ? LINKS.resumeFileName : undefined}
          onClick={blockMissingResume}
          aria-disabled={!resumeReady}
          aria-label={resumeReady ? 'Download resume (PDF)' : 'Download resume, not available yet'}
          title={resumeStatus === 'missing' ? 'Resume coming soon' : undefined}
        >
          Download Resume
          <svg viewBox="0 0 16 16" width="14" height="14" aria-hidden="true" focusable="false">
            <path d="M8 2.5v8M4.5 7 8 10.5 11.5 7M3 13.5h10" fill="none" stroke="currentColor" strokeWidth="1.6" />
          </svg>
        </a>
      </div>

      <div className="hero-content__footer hero-reveal" style={revealOrder(6)}>
        <ul className="hero-content__social" aria-label="Profiles">
          <li>
            <a href={LINKS.github} target="_blank" rel="noopener noreferrer" aria-label="GitHub profile (opens in a new tab)">
              <GitHubIcon />
              <span>GitHub</span>
            </a>
          </li>
          <li>
            <a href={LINKS.linkedin} target="_blank" rel="noopener noreferrer" aria-label="LinkedIn profile (opens in a new tab)">
              <LinkedInIcon />
              <span>LinkedIn</span>
            </a>
          </li>
        </ul>
      </div>
    </div>
  );
}
