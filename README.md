# Charan Sai Yalla · Portfolio

My personal portfolio: an editorial, interactive single-page site, designed and built from scratch with React, TypeScript and Vite.

**Live site:** https://charansaiyalla-portfolio.vercel.app/

## What's inside

- **Intro:** a short loading screen ("Portfolio is being cooked") that splits open like a cinema frame, its text turning into my name as it lands in the homepage's name bar.
- **Home:** a split portrait, half photograph and half painting, with blinking eyes, framed by my two focus areas: full-stack development and AI / ML engineering. Scrolling sends the name bar's letters running off into the corner.
- **About:** a small terminal with `whoami`, `now`, `stack` and `goal` commands that type out their answers, next to a 3D video of me at my desk that types along, plus a loop of the technologies I work with.
- **Projects:** a WebGL circular gallery. Clicking a project opens its details: tech stack, key features and links.
- **Experience:** a journey path through my experience, drawn as you scroll.
- **Achievements:** hackathon, LeetCode and Smart Interviews milestones, and a folder of certificates that open full size.
- **Contact:** a 3D ID card on a lanyard you can drag around, and a form that opens your email app with the message written out.

The site is responsive and respects reduced-motion settings. Phone visitors first see a short note that it is best on a laptop, with a link to copy and a button to continue on the phone.

## Tech stack

| Area | Technology |
| --- | --- |
| Framework | React 19, TypeScript |
| Build tool | Vite |
| 3D and WebGL | Three.js |
| Animation | Motion, CSS, requestAnimationFrame |
| Fonts | Inter Tight, JetBrains Mono (Fontsource) |
| Linting | oxlint |
| Hosting | Vercel, with Vercel Web Analytics |

## Getting started

You need [Node.js](https://nodejs.org/) 20.19+ or 22.12+.

```bash
git clone https://github.com/charansaiyalla/Portfolio.git
cd Portfolio
npm install
npm run dev
```

Then open http://localhost:5173.

| Command | What it does |
| --- | --- |
| `npm run dev` | Starts the development server |
| `npm run build` | Type-checks and builds the site into `dist/` |
| `npm run preview` | Serves the built site locally |
| `npm run lint` | Runs oxlint |

## Project structure

```
src/
  config/       The site's content: profile, about, projects, experience,
                achievements, contact and navigation
  components/   One folder per section (intro, hero, about, projects, ...)
  hooks/        Shared React hooks
  utils/        Smooth scrolling
  assets/       Images, video and certificates
public/         Favicon and resume
scripts/        Python scripts that prepared the portrait and the About video
design/         The original portrait and video those scripts start from
```

Most changes to the content need only the files in `src/config/`. For example, a new project is one more entry in `src/config/projects.ts`.

## Deployment

The site is deployed on Vercel. Every push to `main` builds and publishes it, and Vercel Web Analytics counts visits on the live site.

## Credits

Some components are based on [React Bits](https://reactbits.dev/): Circular Gallery, Logo Loop, Spotlight Card, Folder, Lanyard and Fold Send.

## Contact

- GitHub: [charansaiyalla](https://github.com/charansaiyalla)
- LinkedIn: [charansaiyalla](https://www.linkedin.com/in/charansaiyalla/)
- LeetCode: [charansaiyalla](https://leetcode.com/u/charansaiyalla/)
- Instagram: [charansaiyalla](https://www.instagram.com/charansaiyalla/)
