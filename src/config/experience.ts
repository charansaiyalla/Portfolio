/**
 * The stops on the Experience section's journey path, top to bottom. Add,
 * remove or reorder entries freely: cards alternate left and right on wide
 * screens, and the path is drawn through however many there are.
 *
 *   date     small orange line at the top of the card
 *   name     the place or event, in bold
 *   role     what you did there
 *   line     one short sentence
 *   current  ongoing work: its marker keeps a slow, gentle pulse
 *   href     makes the whole card a link (the last, "next stop" card)
 */
export interface ExperienceStop {
  date: string;
  name: string;
  role: string;
  line: string;
  current?: boolean;
  href?: string;
}

const STOPS: ExperienceStop[] = [
  {
    date: '2024 – 2028',
    name: 'Geethanjali College of Engineering and Technology',
    role: 'B.Tech, Computer Science',
    line: 'Building my base in DSA, databases and system design.',
  },
  {
    date: 'May 2026',
    name: 'VIJAS Technologies',
    role: 'Agentic AI Intern',
    line: 'Cleaned and analysed 5,000+ records for machine learning.',
  },
  {
    date: 'Jun 2026 – Now',
    name: 'Nucleonix Systems',
    role: 'Backend Developer (Client Project)',
    line: '20+ REST APIs and 15+ database models for Dheerah Prahari.',
    current: true,
  },
  {
    date: 'Next',
    name: 'SDE Internship',
    role: 'Open to opportunities',
    line: 'Your team could be the next stop.',
    href: '#contact',
  },
];

export const EXPERIENCE = {
  label: '03 / EXPERIENCE',
  heading: 'My Journey',
  stops: STOPS,
} as const;
