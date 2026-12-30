import miniRedisDashboard from '../assets/projects/miniredis-dashboard.webp';
import portfolioPortrait from '../assets/projects/portfolio-portrait.webp';

/**
 * The projects shown in the Projects gallery, in order. To add a project,
 * add an entry here: the gallery, its card and its details panel all come
 * from this list.
 *
 * Each card's picture is drawn from `cover` (components/projects/covers.ts):
 * a colour theme and the art in its middle, either an image (a screenshot,
 * cropped to fill) or one of the drawn motifs. Give `image` instead to use a
 * ready-made card picture as it is (about 0.78 as wide as it is tall).
 *
 * Leave `github` out while there is no repository: the panel then shows it
 * as not available yet. Leave `live` out when there is no demo: the panel
 * then leaves the Live demo link out.
 */

export type CoverTheme = 'dark' | 'accent' | 'paper' | 'light';

export type CoverArt =
  /** A picture, cropped to fill the middle of the card around `focusX` (0 left … 1 right). */
  | { type: 'image'; src: string; focusX?: number }
  /** An event ticket with a QR code. */
  | { type: 'ticket' }
  /** A long link turning into a short one. */
  | { type: 'link'; long: string; short: string };

export interface Project {
  id: string;
  title: string;
  /** Short field of the project, shown on the card and above the title. */
  category: string;
  /** The one line under the title. */
  tagline: string;
  stack: string[];
  features: string[];
  github?: string;
  live?: string;
  /** The main projects, marked on their card and in their panel. */
  featured?: boolean;
  /** One line along the bottom of the card. */
  focus: string;
  cover: { theme: CoverTheme; art: CoverArt };
  /** A ready-made card picture, used instead of drawing one from `cover`. */
  image?: string;
}

export const PROJECTS: Project[] = [
  {
    id: 'miniredis',
    title: 'MiniRedis',
    category: 'Systems · Databases',
    tagline: 'A Redis-inspired, in-memory key-value database and server, built from scratch in C++20.',
    stack: ['C++20', 'CMake', 'Ninja', 'CTest', 'TCP', 'HTTP', 'RESP', 'Multithreading'],
    features: [
      'Commands such as SET, GET, DELETE, MSET, INCR and EXPIRE, with keys that expire on a TTL',
      'Optional memory limit that evicts the least recently used keys first',
      'Thread-safe storage engine shared by many clients at once',
      'TCP server with part of RESP2 and pipelining, plus a JSON HTTP API',
      'Saves to disk and recovers after a crash, with checksums',
      'Experimental cluster: replication, hash-slot sharding and manual failover',
      'Web GUI with a dashboard, command console, key browser and monitoring',
    ],
    github: 'https://github.com/charansaiyalla/MiniRedis',
    featured: true,
    focus: 'C++20 · Database internals',
    cover: { theme: 'dark', art: { type: 'image', src: miniRedisDashboard, focusX: 0 } },
  },
  {
    id: 'eventra',
    title: 'Eventra',
    category: 'SaaS · Full stack',
    tagline: 'A multi-tenant platform for discovering, managing and ticketing events.',
    stack: ['React', 'TypeScript', 'Tailwind CSS', 'Node.js', 'Express', 'MongoDB', 'Redis', 'Docker', 'Razorpay'],
    features: [
      'Multi-tenant organizations with roles, a permissions matrix and team invitations',
      'Atomic ticket reservations with expiry, run in MongoDB transactions',
      'Razorpay orders, payment verification, webhooks and policy-based refunds',
      'Tickets with signed QR codes, PDF delivery and camera QR check-in',
      'Organizer studio with bookings, finance export, analytics and marketing',
      'Accounts with Argon2id passwords, optional Google sign-in and rotating sessions',
      'Optional AI tools for event descriptions, sales insights and support',
    ],
    github: 'https://github.com/charansaiyalla/Eventra',
    featured: true,
    focus: 'MERN · SaaS architecture',
    cover: { theme: 'accent', art: { type: 'ticket' } },
  },
  {
    id: 'url-shortener',
    title: 'URL Shortener',
    category: 'Backend · APIs',
    tagline: 'A backend service that turns long URLs into short, shareable links.',
    stack: ['Java 21', 'Spring Boot', 'Spring Security', 'PostgreSQL', 'Spring Data JPA / Hibernate', 'Redis', 'JWT', 'Docker', 'AWS', 'Maven'],
    features: [
      'Validates every submitted URL',
      'Generates a unique short code for each link',
      'Stores the original URL with its short code',
      'Redirects visitors from the short link to the original URL',
      'Clear errors for invalid or unknown links',
    ],
    github: 'https://github.com/charansaiyalla/MiniURL',
    focus: 'Backend · API engineering',
    cover: {
      theme: 'paper',
      art: { type: 'link', long: 'https://www.example.com/articles/2026/building-a-url-shortener?ref=portfolio&utm=share', short: '/a7Kx2' },
    },
  },
  {
    id: 'portfolio',
    title: 'Developer Portfolio',
    category: 'Frontend · Creative',
    tagline: 'This website: an editorial, interactive portfolio, designed and built from scratch.',
    stack: ['React', 'TypeScript', 'Vite', 'WebGL', 'CSS'],
    features: [
      'Editorial homepage built around a split painted and monochrome portrait',
      'Scroll-driven animation that sends the name bar\'s letters into the corner',
      'Spring-based smooth scrolling for the wheel, keyboard and navigation',
      'WebGL circular gallery for browsing projects',
      'Magnetic hover effects and a custom scroll gauge',
      'Responsive layouts with reduced-motion support',
    ],
    github: 'https://github.com/charansaiyalla/Portfolio',
    live: 'https://charansaiyalla-portfolio.vercel.app/',
    focus: 'React · TypeScript · Vite',
    cover: { theme: 'light', art: { type: 'image', src: portfolioPortrait, focusX: 0.5 } },
  },
];
