/**
 * Personal content and external links, kept in one place so the components
 * only handle presentation.
 */

export const PROFILE = {
  name: 'Charan Sai Yalla',
  /** Shown by the intro while it loads; it then turns into the name. */
  loadingText: 'Portfolio is being cooked',

  /** Hero, left column. */
  fullStack: {
    heading: 'Full-Stack Development',
    skills: ['MERN Stack', 'Java', 'Spring Boot', 'REST APIs', 'SQL'],
  },

  /** Hero, right column. */
  aiMl: {
    heading: '< AI / ML Engineering />',
    /** On phones: plain, in the left heading's style, mirroring it. */
    phoneHeading: 'AI / ML Engineering',
    skills: ['Python', 'Machine Learning', 'Deep Learning', 'NLP', 'LLMs', 'RAG', 'Generative AI'],
  },

  portraitAlt:
    'Portrait of Charan Sai Yalla: the right half of his face photographed, the left half painted in colourful brush strokes',
} as const;

export const LINKS = {
  github: 'https://github.com/charansaiyalla',
  linkedin: 'https://www.linkedin.com/in/charansaiyalla/',
  leetcode: 'https://leetcode.com/u/charansaiyalla/',
  instagram: 'https://www.instagram.com/charansaiyalla/',

  /**
   * Public contact address: the Contact section's mailto link, and where the
   * contact form's messages are addressed.
   */
  email: 'charanysai1307@gmail.com',

  /** Served from `public/resume.pdf`; replace that file to update the resume. */
  resume: '/resume.pdf',
} as const;
