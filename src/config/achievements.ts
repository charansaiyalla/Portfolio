/**
 * Everything the Achievements section shows, in one place: four steps along
 * a line, each with a box. Edit the numbers and words here; the last step
 * holds the folder of certificates.
 */

/** A large figure with a line of text after it, e.g. "500+" / "problems solved". */
export interface Figure {
  value: string;
  text: string;
}

export interface Certificate {
  title: string;
  issuer: string;
  date: string;
  /**
   * File name (without extension) of a picture of the certificate in
   * src/assets/achievements, e.g. 'graphs-programming-camp' for
   * graphs-programming-camp.webp (.png, .jpg and .jpeg work too). It shows
   * in its card in the folder, between the issuer and the date; without such
   * a file that space stays blank.
   */
  image: string;
  /** What the certificate says, for people who cannot see the picture. */
  alt: string;
}

/**
 * The clickable logo in the middle of a card: a link (opens in a new tab)
 * with the logo in a tile and a short label under it.
 *   logo       which logo: an outlined trophy, the navbar's LeetCode icon,
 *              or src/assets/achievements/smart-interviews.png
 *   label      the small text under the tile (an arrow is added)
 *   ariaLabel  what screen readers announce for the link
 */
export interface LogoLink {
  href: string;
  logo: 'trophy' | 'leetcode' | 'smart-interviews';
  label: string;
  ariaLabel: string;
}

export type Milestone =
  | {
      kind: 'figures';
      index: string;
      label: string;
      /** Optional title and a muted line under it, above the figures. */
      title?: string;
      meta?: string;
      figures: Figure[];
      /** Shown between the top text and the last figure. */
      link?: LogoLink;
    }
  | {
      kind: 'certificates';
      index: string;
      label: string;
      hint: string;
      certificates: Certificate[];
    };

const MILESTONES: Milestone[] = [
  {
    kind: 'figures',
    index: '01',
    label: 'HACKATHON',
    title: 'Best Technical Implementation',
    meta: 'CodeSprint 2026, Aug 2026',
    figures: [
      {
        value: '205',
        text: 'teams competed. Built DemandIQ, an AI demand forecasting platform, in 8 hours.',
      },
    ],
    link: {
      href: 'https://www.linkedin.com/feed/update/urn:li:activity:7492059711601590272/',
      logo: 'trophy',
      label: 'VIEW POST',
      ariaLabel: 'View my CodeSprint 2026 post on LinkedIn (opens in a new tab)',
    },
  },
  {
    kind: 'figures',
    index: '02',
    label: 'LEETCODE',
    figures: [
      { value: '500+', text: 'problems solved' },
      { value: '1,881', text: 'peak contest rating with the Knight badge' },
    ],
    link: {
      href: 'https://leetcode.com/u/charansaiyalla/',
      logo: 'leetcode',
      label: 'VIEW PROFILE',
      ariaLabel: 'View my LeetCode profile (opens in a new tab)',
    },
  },
  {
    kind: 'figures',
    index: '03',
    label: 'SMART INTERVIEWS',
    figures: [
      { value: 'Top 5%', text: 'of the leaderboard' },
      { value: '3K rank', text: 'among 66K+ coders' },
    ],
    link: {
      href: 'https://smartinterviews.in/profile/Charansaiyalla',
      logo: 'smart-interviews',
      label: 'VIEW PROFILE',
      ariaLabel: 'View my Smart Interviews profile (opens in a new tab)',
    },
  },
  {
    kind: 'certificates',
    index: '04',
    label: 'CERTIFICATES',
    hint: 'Click to open',
    certificates: [
      {
        title: 'Best Technical Implementation',
        issuer: 'CodeSprint 2026',
        date: 'Aug 2026',
        image: 'codesprint-2026',
        alt: 'Certificate of Merit from Audisankara (Deemed to be University) awarded to Yalla Charan Sai for the Best Technical Implementation Award at CodeSprint 2026, an 8-hour national level hackathon, on August 8, 2026.',
      },
      {
        title: 'Advanced LLM Systems Bootcamp',
        issuer: 'GCET with IEEE',
        date: 'Mar 2026',
        image: 'advanced-llm-systems-bootcamp',
        alt: 'Certificate of Merit from Geethanjali College of Engineering and Technology to Charan Sai, for developing and submitting the project "AI Image analyzer" during the 5-Day Bootcamp on Advanced LLM Systems, 9 to 13 March 2026, with the IEEE GCET Student Branch and IEEE CIS Student Branch Chapter.',
      },
      {
        title: 'Graphs Programming Camp',
        issuer: 'AlgoUniversity',
        date: 'Mar 2026',
        image: 'graphs-programming-camp',
        alt: 'AlgoUniversity Graph Theory Programming Camp certificate presented to Yalla Charan Sai, for completing the Graphs Programming Camp under Codeforces Master Manas Kumar Verma and solving 17 advanced graph problems.',
      },
    ],
  },
];

export const ACHIEVEMENTS = {
  label: '04 / ACHIEVEMENTS',
  heading: 'Proof of Work',
  milestones: MILESTONES,
} as const;
