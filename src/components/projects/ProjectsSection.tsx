import { useMemo } from 'react';
import { PROJECTS, type Project } from '../../config/projects';
import { CircularGallery } from './CircularGallery';
import { useProjectCovers } from './covers';
import './projects.css';

const number = (index: number) => String(index + 1).padStart(2, '0');

function ArrowIcon() {
  return (
    <svg className="project__arrow" width="14" height="14" viewBox="0 0 14 14" fill="none" aria-hidden="true">
      <path d="M4 10L10 4M5 4h5v5" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

function GitHubIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true">
      <path
        fill="currentColor"
        d="M8 0C3.58 0 0 3.58 0 8c0 3.54 2.29 6.53 5.47 7.59.4.07.55-.17.55-.38 0-.19-.01-.82-.01-1.49-2.01.37-2.53-.49-2.69-.94-.09-.23-.48-.94-.82-1.13-.28-.15-.68-.52-.01-.53.63-.01 1.08.58 1.23.82.72 1.21 1.87.87 2.33.66.07-.52.28-.87.51-1.07-1.78-.2-3.64-.89-3.64-3.95 0-.87.31-1.59.82-2.15-.08-.2-.36-1.02.08-2.12 0 0 .67-.21 2.2.82.64-.18 1.32-.27 2-.27.68 0 1.36.09 2 .27 1.53-1.04 2.2-.82 2.2-.82.44 1.1.16 1.92.08 2.12.51.56.82 1.27.82 2.15 0 3.07-1.87 3.75-3.65 3.95.29.25.54.73.54 1.48 0 1.07-.01 1.93-.01 2.2 0 .21.15.46.55.38A8.013 8.013 0 0016 8c0-4.42-3.58-8-8-8z"
      />
    </svg>
  );
}

/** The details of one project, shown beside its open card. */
function ProjectDetails({ project, index }: { project: Project; index: number }) {
  return (
    <article className="project" aria-labelledby={`project-${project.id}`}>
      <p className="project__label">
        <span className="project__index">{number(index)}</span>
        <span aria-hidden="true">/</span>
        {project.category}
        {project.featured && <span className="project__tag">Featured</span>}
      </p>
      <h3 id={`project-${project.id}`} className="project__title">
        {project.title}
      </h3>
      <p className="project__tagline">{project.tagline}</p>

      <div className="project__group">
        <h4 className="project__heading">Tech stack</h4>
        {project.stack.length ? (
          <ul className="project__stack">
            {project.stack.map((tech) => (
              <li key={tech}>{tech}</li>
            ))}
          </ul>
        ) : (
          <p className="project__pending">To be added soon.</p>
        )}
      </div>

      <div className="project__group">
        <h4 className="project__heading">Key features</h4>
        <ul className="project__features">
          {project.features.map((feature) => (
            <li key={feature}>{feature}</li>
          ))}
        </ul>
      </div>

      <div className="project__links">
        {project.github ? (
          <a className="project__link project__link--primary" href={project.github} target="_blank" rel="noreferrer">
            <GitHubIcon />
            GitHub
            <ArrowIcon />
          </a>
        ) : (
          <span className="project__link project__link--off">GitHub · not available yet</span>
        )}
        {project.live ? (
          <a className="project__link" href={project.live} target="_blank" rel="noreferrer">
            Live demo
            <ArrowIcon />
          </a>
        ) : (
          <span className="project__link project__link--off">Live demo · not available yet</span>
        )}
      </div>
    </article>
  );
}

/**
 * Projects: a box holding a circular gallery of the projects
 * (config/projects.ts). The wheel inside the box spins the gallery rather
 * than the page; outside it, the page scrolls on. Clicking a project expands
 * its card into the box with its details beside it.
 */
export function ProjectsSection() {
  const covers = useProjectCovers(PROJECTS);
  const items = useMemo(
    () => PROJECTS.map((project, index) => ({ image: covers[index] ?? '', text: project.title })),
    [covers],
  );

  return (
    <section id="projects" className="projects" aria-labelledby="projects-heading">
      <div className="projects__inner">
        <header className="projects__header">
          <div>
            <p className="projects__label">
              <span className="projects__index">02</span>
              <span aria-hidden="true">/</span>
              SELECTED WORK
            </p>
            <h2 id="projects-heading" className="projects__heading">
              Projects
            </h2>
          </div>
          <p className="projects__hint">
            <span className="projects__hint--pointer">Scroll or drag inside the box to spin · Click a project to open it</span>
            <span className="projects__hint--touch">Swipe sideways to spin · Tap a project to open it</span>
          </p>
        </header>

        <div className="projects__box">
          <CircularGallery
            items={items}
            label="Projects"
            renderPanel={(index) => {
              const project = PROJECTS[index];
              return project ? <ProjectDetails project={project} index={index} /> : null;
            }}
            bend={3}
            textColor="#1b1b1b"
            borderRadius={0.05}
            itemSize={1.06}
            scrollSpeed={3}
            scrollEase={0.06}
            gap={0.3}
            fadeEdges={0.1}
            shadow={0.22}
          />
        </div>
      </div>
    </section>
  );
}
