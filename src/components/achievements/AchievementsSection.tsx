import { useEffect, useRef, useState, type CSSProperties } from 'react';
import { createPortal } from 'react-dom';
import smartInterviewsLogo from '../../assets/achievements/smart-interviews.png';
import { ACHIEVEMENTS, type Certificate, type LogoLink, type Milestone } from '../../config/achievements';
import { usePrefersReducedMotion } from '../../hooks/usePrefersReducedMotion';
import { LeetCodeIcon } from '../common/LeetCodeIcon';
import Folder, { type FolderEntry } from './Folder';
import './achievements.css';

/**
 * Pictures of the certificates, if any have been added to
 * src/assets/achievements, by file name without the extension (matched
 * against each certificate's `image` in config/achievements.ts).
 */
const CERTIFICATE_IMAGES: Record<string, string> = Object.fromEntries(
  Object.entries(
    import.meta.glob<string>('../../assets/achievements/*.{png,jpg,jpeg,webp}', {
      eager: true,
      import: 'default',
    }),
  ).map(([path, url]) => [path.replace(/^.*\/|\.[^.]+$/g, ''), url]),
);

/**
 * A certificate as the folder holds it: a card with its title and issuer at
 * the top, the certificate itself in the space below (when there is a
 * picture of it) and the date at the bottom. The small picture is only a
 * preview (the card's text names it); opening the card shows it full size.
 */
function certificateEntry(certificate: Certificate): FolderEntry {
  const image = CERTIFICATE_IMAGES[certificate.image];
  return {
    title: certificate.title,
    content: (
      <div className="certificate">
        <span className="certificate__mark" aria-hidden="true" />
        <span className="certificate__title">{certificate.title}</span>
        <span className="certificate__issuer">{certificate.issuer}</span>
        {image ? (
          <span className="certificate__picture">
            <img src={image} alt="" draggable={false} loading="lazy" decoding="async" />
          </span>
        ) : (
          <span className="certificate__space" />
        )}
        <span className="certificate__date">{certificate.date}</span>
      </div>
    ),
  };
}

/** The folder's open spread is about this wide at size 1 (three certificates). */
const SPREAD_AT_SIZE_1 = 380;
/** The open spread may reach a little past the box's sides. */
const SPREAD_OVERHANG = 1.12;
const FOLDER_SIZE = { min: 0.75, max: 1.1 };

/** A folder size whose open spread (nearly) fits the box, whatever its width. */
function useFolderSize() {
  const boxRef = useRef<HTMLDivElement>(null);
  const [size, setSize] = useState(0.9);
  useEffect(() => {
    const box = boxRef.current;
    if (!box) return;
    const observer = new ResizeObserver(([entry]) => {
      const room = entry.contentRect.width * SPREAD_OVERHANG;
      const fit = Math.min(FOLDER_SIZE.max, Math.max(FOLDER_SIZE.min, room / SPREAD_AT_SIZE_1));
      setSize(Math.round(fit * 20) / 20);
    });
    observer.observe(box);
    return () => observer.disconnect();
  }, []);
  return [boxRef, size] as const;
}

/**
 * True once a fraction of the element is on screen (and stays true), so
 * the line draws once. Without IntersectionObserver it is true at once.
 */
function useSeenOnce<T extends Element>(threshold: number) {
  const ref = useRef<T>(null);
  const [seen, setSeen] = useState(() => typeof IntersectionObserver === 'undefined');
  useEffect(() => {
    const element = ref.current;
    if (!element || seen) return;
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry?.isIntersecting) {
          setSeen(true);
          observer.disconnect();
        }
      },
      { threshold },
    );
    observer.observe(element);
    return () => observer.disconnect();
  }, [seen, threshold]);
  return [ref, seen] as const;
}

/** A file name for saving a certificate, e.g. codesprint-2026-certificate.png. */
function downloadName(certificate: Certificate, url: string) {
  const extension = url.split('?')[0].match(/\.[a-z0-9]+$/i)?.[0] ?? '';
  return `${certificate.image}-certificate${extension}`;
}

/**
 * A certificate at full size, from the original file: above the whole page
 * (a modal dialog, in the top layer), as large as the screen allows and
 * never enlarged past its own pixels. It is an ordinary image, so the
 * browser's own right-click menu can save or copy it; there is a Download
 * button too. Escape, the close button or a click outside closes it, and
 * focus goes back to the certificate in the folder.
 */
function CertificateViewer({ certificate, onClose }: { certificate: Certificate; onClose: () => void }) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const image = CERTIFICATE_IMAGES[certificate.image];

  useEffect(() => {
    const dialog = dialogRef.current;
    if (dialog && !dialog.open) dialog.showModal();
  }, []);

  return createPortal(
    <dialog
      ref={dialogRef}
      className="certificate-viewer"
      aria-labelledby="certificate-viewer-title"
      onClose={onClose}
      onClick={(event) => {
        // A click on the dimmed backdrop (the dialog itself), not its content.
        if (event.target === event.currentTarget) dialogRef.current?.close();
      }}
      onKeyDown={(event) => {
        // Escape closes only this, not the folder underneath as well.
        if (event.key === 'Escape') event.stopPropagation();
      }}
    >
      <figure className="certificate-viewer__figure">
        <img className="certificate-viewer__image" src={image} alt={certificate.alt} />
        <figcaption className="certificate-viewer__caption">
          <span>
            <span id="certificate-viewer-title" className="certificate-viewer__title">
              {certificate.title}
            </span>
            <span className="certificate-viewer__meta">
              {certificate.issuer} · {certificate.date}
            </span>
          </span>
          <span className="certificate-viewer__actions">
            <a className="certificate-viewer__button" href={image} download={downloadName(certificate, image)}>
              Download
            </a>
            <button
              type="button"
              className="certificate-viewer__button"
              onClick={() => dialogRef.current?.close()}
              autoFocus
            >
              Close
            </button>
          </span>
        </figcaption>
      </figure>
    </dialog>,
    document.body,
  );
}

function CertificatesBox({ milestone }: { milestone: Extract<Milestone, { kind: 'certificates' }> }) {
  const [boxRef, size] = useFolderSize();
  const [opened, setOpened] = useState(false);
  const [viewing, setViewing] = useState<Certificate | null>(null);
  return (
    <div ref={boxRef} className="milestone__box milestone__box--folder">
      <div className="milestone__folder">
        <Folder
          items={milestone.certificates.map(certificateEntry)}
          color="#2a2624"
          theme="light"
          openOn="click"
          // Opening a certificate shows it full size (CertificateViewer)
          // rather than the folder's small zoom.
          zoomOnClick={false}
          label="Certificates"
          size={size}
          onOpenChange={(open) => {
            if (open) setOpened(true);
          }}
          onItemClick={(_, index) => {
            const certificate = milestone.certificates[index];
            if (certificate && CERTIFICATE_IMAGES[certificate.image]) setViewing(certificate);
          }}
        />
      </div>
      <p className="milestone__hint" data-hidden={opened ? '' : undefined} aria-hidden="true">
        {milestone.hint}
      </p>
      {viewing && <CertificateViewer certificate={viewing} onClose={() => setViewing(null)} />}
    </div>
  );
}

/** An outlined trophy with a small orange star (the hackathon card's logo). */
function TrophyIcon() {
  return (
    <svg className="logo-link__svg" viewBox="0 0 48 48" aria-hidden="true" focusable="false">
      <g fill="none" stroke="#1b1b1b" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <path d="M15 8h18v11a9 9 0 0 1-18 0V8Z" />
        <path d="M15 12H9.5v3a6 6 0 0 0 6 6" />
        <path d="M33 12h5.5v3a6 6 0 0 1-6 6" />
        <path d="M24 28v7" />
        <path d="M18 40h12" />
        <path d="M20 35h8l1 5H19l1-5Z" />
      </g>
      <path
        fill="#ff4b0b"
        d="m24 12.2 1.53 3.1 3.42.5-2.47 2.41.58 3.4L24 20l-3.06 1.61.58-3.4-2.47-2.41 3.42-.5L24 12.2Z"
      />
    </svg>
  );
}

function Logo({ logo }: { logo: LogoLink['logo'] }) {
  if (logo === 'trophy') return <TrophyIcon />;
  if (logo === 'leetcode') {
    return (
      <span className="logo-link__svg logo-link__svg--leetcode">
        <LeetCodeIcon size={48} />
      </span>
    );
  }
  return <img className="logo-link__img" src={smartInterviewsLogo} alt="" width={200} height={200} decoding="async" />;
}

/**
 * The clickable logo in the middle of a card: one link (the tile and its
 * label), opening in a new tab. Only this is clickable, not the card.
 */
function LogoTile({ link }: { link: LogoLink }) {
  return (
    <a className="logo-link" href={link.href} target="_blank" rel="noopener noreferrer" aria-label={link.ariaLabel}>
      <span className="logo-link__tile">
        <Logo logo={link.logo} />
      </span>
      <span className="logo-link__label">
        {link.label} <span className="logo-link__arrow">↗</span>
      </span>
    </a>
  );
}

function FigureText({ value, text }: { value: string; text: string }) {
  return (
    <p className="milestone__part figure">
      <span className="figure__value">{value}</span> <span className="figure__text">{text}</span>
    </p>
  );
}

/**
 * Top text, the logo, bottom text. The three bands line up across the
 * cards of a row (achievements.css), so the logos sit on one line.
 */
function FiguresBox({ milestone }: { milestone: Extract<Milestone, { kind: 'figures' }> }) {
  const [first, ...rest] = milestone.figures;
  const top = milestone.title ? null : first;
  const bottom = milestone.title ? milestone.figures : rest;
  return (
    <div className="milestone__box milestone__box--figures">
      <div className="milestone__top">
        {milestone.title ? (
          <div className="milestone__part">
            <p className="milestone__title">{milestone.title}</p>
            {milestone.meta && <p className="milestone__meta">{milestone.meta}</p>}
          </div>
        ) : (
          top && <FigureText value={top.value} text={top.text} />
        )}
      </div>
      <div className="milestone__middle">{milestone.link && <LogoTile link={milestone.link} />}</div>
      <div className="milestone__bottom">
        {bottom.map((figure) => (
          <FigureText key={figure.value} value={figure.value} text={figure.text} />
        ))}
      </div>
    </div>
  );
}

/**
 * Achievements, on the white of the Projects section: four steps along one
 * line, a box under each dot. When 30% of the section is on screen the line
 * draws itself from left to right, once; as it reaches each dot the dot
 * fills, its connector grows down and its box rises in (achievements.css).
 * From 600 to 1000px the steps sit two by two, each row with its own line;
 * below 600px the line runs down the left. The steps are an ordered list;
 * the line and dots are decoration, hidden from screen readers. With reduced
 * motion, or before the script runs, everything is shown finished.
 */
export function AchievementsSection() {
  const reducedMotion = usePrefersReducedMotion();
  const [sectionRef, seen] = useSeenOnce<HTMLElement>(0.3);
  const [index, title] = ACHIEVEMENTS.label.split(' / ');
  const state = reducedMotion ? undefined : seen ? 'drawn' : 'waiting';

  return (
    <section ref={sectionRef} id="achievements" className="achievements" aria-labelledby="achievements-heading">
      <div className="achievements__inner">
        <header className="achievements__header">
          <p className="achievements__label">
            <span className="achievements__index">{index}</span>
            <span aria-hidden="true">/</span>
            {title}
          </p>
          <h2 id="achievements-heading" className="achievements__heading">
            {ACHIEVEMENTS.heading}
            <span className="achievements__dot">.</span>
          </h2>
        </header>

        <ol className="milestones" data-state={state}>
          {ACHIEVEMENTS.milestones.map((milestone, i) => (
            <li
              key={milestone.index}
              className={`milestone milestone--${milestone.kind}`}
              style={{ '--step': i } as CSSProperties}
            >
              <h3 className="milestone__label">
                <span className="milestone__index">{milestone.index}</span> {milestone.label}
              </h3>
              <span className="milestone__track" aria-hidden="true">
                <span className="milestone__rail" />
                <span className="milestone__dot" />
              </span>
              <span className="milestone__connector" aria-hidden="true" />
              {milestone.kind === 'certificates' ? (
                <CertificatesBox milestone={milestone} />
              ) : (
                <FiguresBox milestone={milestone} />
              )}
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}
