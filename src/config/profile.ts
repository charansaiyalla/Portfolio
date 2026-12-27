/**
 * Personal content and external links, kept in one place so the hero
 * components only handle presentation.
 */

export const PROFILE = {
  eyebrow: "HELLO, WORLD. I'M",
  name: 'CHARAN SAI YALLA',
  title: 'SOFTWARE DEVELOPER',
  description:
    "I'm a Computer Science undergraduate focused on backend engineering, data structures, and system design. I enjoy building reliable software, understanding how systems work internally, and solving engineering problems.",
  // From the Technical Skills section of the resume (public/resume.pdf).
  specialization: [
    'C++',
    'Java',
    'TypeScript',
    'Spring Boot',
    'Node.js',
    'PostgreSQL',
    'Redis',
    'Docker',
    'Data Structures & Algorithms',
    'System Design',
  ],
  portraitAlt: 'Portrait of Charan Sai Yalla rendered in green ASCII characters',
} as const;

export const LINKS = {
  github: 'https://github.com/charansaiyalla',
  linkedin: 'https://www.linkedin.com/in/charansaiyalla/',

  /**
   * Served from `public/resume.pdf`; replace that file to update the resume.
   * If it is ever missing, the Download Resume button shows as disabled
   * instead of linking to a missing page.
   */
  resume: '/resume.pdf',
  resumeFileName: 'Charan-Sai-Yalla-Resume.pdf',

  /**
   * "View Projects" scrolls to the element with this id. The Projects section
   * is not built yet; give it `id="projects"` and the button starts working.
   */
  projectsSectionId: 'projects',
} as const;
