/** Content of the About section, kept apart from its presentation. */

/** What a terminal command answers, and how it is laid out. */
export type Answer =
  /** A main line, then a smaller muted one under it. */
  | { kind: 'text'; main: string; detail: string }
  /** Rows of a group name (small orange mono) and its items. */
  | { kind: 'stack'; groups: { name: string; items: string[] }[] };

export interface Command {
  /** Typed after the prompt and shown on its button. */
  name: string;
  answer: Answer;
}

const COMMANDS: Command[] = [
  {
    name: 'whoami',
    answer: {
      kind: 'text',
      main: "I'm Charan Sai Yalla, an aspiring Software Engineer passionate about turning ideas into reliable, scalable software.",
      detail:
        'I work across Full-Stack Development, Java Backend Engineering, and AI/ML, and I enjoy designing efficient architectures and building solutions that solve real-world problems.',
    },
  },
  {
    name: 'now',
    answer: {
      kind: 'text',
      main: "I'm exploring AI/ML through hands-on projects while strengthening my Java Backend Engineering skills.",
      detail: "I'm also learning System Design, distributed systems, and scalable application architecture.",
    },
  },
  {
    name: 'stack',
    answer: {
      kind: 'stack',
      groups: [
        { name: 'Languages', items: ['Java', 'C++', 'Python', 'JavaScript', 'TypeScript', 'SQL'] },
        { name: 'Frontend', items: ['React.js', 'HTML5', 'CSS3', 'Tailwind CSS'] },
        { name: 'Backend', items: ['Node.js', 'Express.js', 'REST APIs', 'Spring Boot'] },
        { name: 'Databases & Caching', items: ['MySQL', 'MongoDB', 'PostgreSQL', 'Redis'] },
        { name: 'AI/ML & Data', items: ['NumPy', 'Pandas', 'Machine Learning', 'Data Analysis'] },
        { name: 'Tools & Platforms', items: ['Git', 'GitHub', 'Docker', 'AWS', 'Postman', 'VS Code', 'IntelliJ IDEA'] },
      ],
    },
  },
  {
    name: 'goal',
    answer: {
      kind: 'text',
      main: 'My goal is to become a skilled Software Development Engineer who can design, develop, and scale reliable software systems.',
      detail:
        'I aspire to work on challenging engineering problems and understand not just how to write code, but how to build great software.',
    },
  },
];

export const ABOUT = {
  label: '01 / INTRODUCTION',
  /** Shown with an orange dot after it, like the other sections. */
  heading: 'About Me',
  /** The terminal's title bar. */
  host: 'charan@portfolio',
  /** Run on its own the first time the section comes into view. */
  firstCommand: 'whoami',
  commands: COMMANDS,
  /** Under the desk video: what makes it move, then what shows while it does. */
  videoHint: 'Pick a command and watch me type',
  videoTyping: 'typing',
  /** The scrolling strip of technologies under the terminal and video. */
  tech: ['Java', 'Spring Boot', 'Node.js', 'React', 'C++', 'Python', 'TypeScript', 'PostgreSQL', 'Redis', 'MongoDB', 'Docker'],
  visualLabel: 'Animated 3D illustration of Charan seated at a desk, typing on a laptop.',
} as const;
