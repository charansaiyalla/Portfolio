import { lazy, Suspense, useEffect, useRef, useState } from 'react';
import cardFrontStatic from '../../assets/contact/lanyard-card-front.webp';
import { CONTACT } from '../../config/contact';
import { LINKS } from '../../config/profile';
import { useMediaQuery } from '../../hooks/useMediaQuery';
import { usePrefersReducedMotion } from '../../hooks/usePrefersReducedMotion';
import { isGliding, locked } from '../../utils/smoothScroll';
import { ContactForm } from './ContactForm';
import './contact.css';

/** The 3D card and three.js, in their own chunk: fetched only when needed. */
const loadStage = () => import('./LanyardStage');
const LanyardStage = lazy(loadStage);
/** The card is set up ahead of time, out of view, in a quiet moment this
 *  long after the page opens (setting it up stalls the page briefly, so
 *  never while it scrolls), and drops the moment Contact is reached. */
const PREPARE_AFTER = 3000;

type Idle = { cancel: () => void };
function whenIdle(callback: () => void): Idle {
  if (window.requestIdleCallback) {
    const handle = window.requestIdleCallback(callback, { timeout: 4000 });
    return { cancel: () => window.cancelIdleCallback(handle) };
  }
  const handle = window.setTimeout(callback, 200);
  return { cancel: () => window.clearTimeout(handle) };
}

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
 * Contact: an ID card hanging on a lanyard, and the form. The card is the
 * real 3D React Bits Lanyard: on wide screens spread over the whole section
 * behind the form (the card on the left, the form on the right); below
 * 900px hanging in a block of its own above the form (it can be pulled
 * down behind the text), grabbed with a double-tap and hold so that
 * swiping over it still scrolls the page. Its code starts
 * loading when the section is about 600px away (1500px on narrow screens),
 * and it is mounted (and drops in) once a quarter of the section is on
 * screen (on narrow screens, as soon as its top is), even mid-glide. It is
 * set up ahead of time, out of view, in a quiet moment soon
 * after the page opens, so it drops at once and a first trip to Contact
 * never stutters. With reduced motion, or
 * without WebGL, a still image of the card front is shown instead and
 * three.js is never loaded.
 */
export function ContactSection() {
  const sectionRef = useRef<HTMLElement>(null);
  const wide = useMediaQuery('(min-width: 900px)');
  const reducedMotion = usePrefersReducedMotion();
  const live = !reducedMotion && supportsWebGL();
  const [mounted, setMounted] = useState(false);
  const [arrived, setArrived] = useState(false);
  const mountedRef = useRef(false);
  const [index, title] = CONTACT.label.split(' / ');

  useEffect(() => {
    mountedRef.current = mounted;
  }, [mounted]);

  // Sets the card up ahead of time, in a quiet moment: not during the intro,
  // the mobile menu or a glide.
  useEffect(() => {
    if (!live || mounted) return;
    let cancelled = false;
    let idle: Idle | null = null;
    const prepare = () => {
      if (cancelled) return;
      if (isGliding() || locked()) idle = whenIdle(prepare);
      else setMounted(true);
    };
    const timer = window.setTimeout(() => {
      void loadStage().then(() => {
        if (!cancelled) idle = whenIdle(prepare);
      });
    }, PREPARE_AFTER);
    return () => {
      cancelled = true;
      window.clearTimeout(timer);
      idle?.cancel();
    };
  }, [live, mounted]);

  useEffect(() => {
    const section = sectionRef.current;
    if (!live || arrived || !section) return;
    // The card drops as soon as Contact comes into view, even while a glide
    // (the navbar) is still bringing it in: it is already set up. If it is
    // not set up yet, that waits for the glide to stop, so setting it up
    // never stutters the glide.
    let wait = 0;
    const landed = () => mountedRef.current || !isGliding();
    const arriveWhenLanded = () => {
      if (!landed()) {
        wait = requestAnimationFrame(arriveWhenLanded);
        return;
      }
      setMounted(true);
      setArrived(true);
    };
    // Narrow screens: the card sits at the section's top, so it is fetched
    // further ahead and drops as soon as the section's top is on screen.
    const near = new IntersectionObserver(
      ([entry]) => {
        if (entry?.isIntersecting) {
          void loadStage();
          near.disconnect();
        }
      },
      { rootMargin: wide ? '600px 0px' : '1500px 0px' },
    );
    const seen = new IntersectionObserver(
      ([entry]) => {
        if (entry?.isIntersecting && !wait) arriveWhenLanded();
      },
      wide ? { threshold: 0.25 } : { rootMargin: '0px 0px -12% 0px' },
    );
    near.observe(section);
    seen.observe(section);
    return () => {
      near.disconnect();
      seen.disconnect();
      cancelAnimationFrame(wait);
    };
  }, [live, arrived, wide]);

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
              <LanyardStage layout={wide ? 'wide' : 'narrow'} play={arrived} />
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
