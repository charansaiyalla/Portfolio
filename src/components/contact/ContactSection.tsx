import { lazy, Suspense, useEffect, useRef, useState } from 'react';
import cardFrontStatic from '../../assets/contact/lanyard-card-front.webp';
import { CONTACT } from '../../config/contact';
import { LINKS } from '../../config/profile';
import { useMediaQuery } from '../../hooks/useMediaQuery';
import { usePrefersReducedMotion } from '../../hooks/usePrefersReducedMotion';
import { ContactForm } from './ContactForm';
import './contact.css';

/** The 3D card and three.js, in their own chunk: fetched only when needed. */
const loadStage = () => import('./LanyardStage');
const LanyardStage = lazy(loadStage);

let webglSupport: boolean | undefined;
function supportsWebGL() {
  if (webglSupport === undefined) {
    try {
      const canvas = document.createElement('canvas');
      webglSupport = !!(canvas.getContext('webgl2') || canvas.getContext('webgl'));
    } catch {
      webglSupport = false;
    }
  }
  return webglSupport;
}

const SOCIAL = [
  { href: LINKS.github, name: 'GitHub', label: 'GitHub profile (opens in a new tab)' },
  { href: LINKS.linkedin, name: 'LinkedIn', label: 'LinkedIn profile (opens in a new tab)' },
  { href: LINKS.leetcode, name: 'LeetCode', label: 'LeetCode profile (opens in a new tab)' },
  { href: LINKS.instagram, name: 'Instagram', label: 'Instagram profile (opens in a new tab)' },
  { href: LINKS.resume, name: 'Resume', label: 'Resume (PDF, opens in a new tab)' },
];

/**
 * Contact: an ID card hanging on a lanyard on the left, the form on the
 * right. On wide screens the card is the real 3D React Bits Lanyard, spread
 * over the whole section behind the form. Its code starts loading when the
 * section is about 600px away, and it is mounted (and drops in) once a
 * quarter of the section is on screen. Below 900px, with reduced motion, or
 * without WebGL, a still image of the card front is shown instead and
 * three.js is never loaded.
 */
export function ContactSection() {
  const sectionRef = useRef<HTMLElement>(null);
  const wide = useMediaQuery('(min-width: 900px)');
  const reducedMotion = usePrefersReducedMotion();
  const live = wide && !reducedMotion && supportsWebGL();
  const [mounted, setMounted] = useState(false);
  const [index, title] = CONTACT.label.split(' / ');

  useEffect(() => {
    const section = sectionRef.current;
    if (!live || mounted || !section) return;
    const near = new IntersectionObserver(
      ([entry]) => {
        if (entry?.isIntersecting) {
          void loadStage();
          near.disconnect();
        }
      },
      { rootMargin: '600px 0px' },
    );
    const seen = new IntersectionObserver(
      ([entry]) => {
        if (entry?.isIntersecting) setMounted(true);
      },
      { threshold: 0.25 },
    );
    near.observe(section);
    seen.observe(section);
    return () => {
      near.disconnect();
      seen.disconnect();
    };
  }, [live, mounted]);

  return (
    <section
      ref={sectionRef}
      id="contact"
      className="contact"
      data-live={live || undefined}
      aria-labelledby="contact-heading"
    >
      {live && (
        <div className="contact__stage-wrap" role="img" aria-label={CONTACT.cardAlt}>
          {mounted && (
            <Suspense fallback={null}>
              <LanyardStage />
            </Suspense>
          )}
        </div>
      )}

      <div className="contact__inner">
        <div className="contact__content">
          <p className="contact__label">
            <span className="contact__index">{index}</span>
            <span aria-hidden="true">/</span>
            {title}
          </p>
          <h2 id="contact-heading" className="contact__heading">
            {CONTACT.heading}
            <span className="contact__dot">.</span>
          </h2>
          <p className="contact__lead">{CONTACT.lead}</p>

          <ContactForm />

          <div className="contact__links">
            {LINKS.email && (
              <a className="contact__mail" href={`mailto:${LINKS.email}`}>
                {LINKS.email}
              </a>
            )}
            <ul className="contact__social">
              {SOCIAL.map((link) => (
                <li key={link.name}>
                  <a href={link.href} target="_blank" rel="noopener noreferrer" aria-label={link.label}>
                    {link.name}
                    <span aria-hidden="true">↗</span>
                  </a>
                </li>
              ))}
            </ul>
          </div>
        </div>

        {!live && (
          <figure className="contact__card">
            <img
              src={cardFrontStatic}
              alt={CONTACT.cardAlt}
              width={720}
              height={1012}
              loading="lazy"
              decoding="async"
            />
          </figure>
        )}
      </div>
    </section>
  );
}
