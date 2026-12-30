import { useEffect, useState } from 'react';
import { MOBILE_NOTICE } from '../../config/mobileNotice';
import './mobile-notice.css';
import { markMobileNoticeSeen } from './mobileNoticeSeen';

/** The fade out before the intro takes over (mobile-notice.css). */
const LEAVE_MS = 350;

/** Copies text, also where the Clipboard API is missing (plain http). */
async function copyText(text: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    const field = document.createElement('textarea');
    field.value = text;
    field.setAttribute('readonly', '');
    field.style.cssText = 'position:fixed;opacity:0;pointer-events:none';
    document.body.append(field);
    field.select();
    const done = document.execCommand('copy');
    field.remove();
    return done;
  }
}

interface MobileNoticeProps {
  /** Called once the notice has faded out. */
  onContinue: () => void;
}

/**
 * The first screen on a phone: the site is best on a laptop, with a link to
 * copy for it, and a button to continue on the phone, which hands over to
 * the intro. It is shown once per browser session.
 */
export function MobileNotice({ onContinue }: MobileNoticeProps) {
  const [copied, setCopied] = useState(false);
  const [leaving, setLeaving] = useState(false);
  // The address without its https:// and closing slash.
  const site = MOBILE_NOTICE.siteUrl.replace(/^https?:\/\//, '').replace(/\/$/, '');

  useEffect(() => {
    if (!copied) return;
    const timer = window.setTimeout(() => setCopied(false), 2000);
    return () => window.clearTimeout(timer);
  }, [copied]);

  useEffect(() => {
    if (!leaving) return;
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const timer = window.setTimeout(onContinue, reduced ? 0 : LEAVE_MS);
    return () => window.clearTimeout(timer);
  }, [leaving, onContinue]);

  const handleCopy = async () => {
    if (await copyText(MOBILE_NOTICE.siteUrl)) setCopied(true);
  };

  const handleContinue = () => {
    markMobileNoticeSeen();
    setLeaving(true);
  };

  return (
    <div
      className={`notice${leaving ? ' notice--leaving' : ''}`}
      role="dialog"
      aria-modal="true"
      aria-labelledby="notice-heading"
      aria-describedby="notice-lead"
    >
      <div className="notice__inner">
        <p className="notice__logo" aria-hidden="true">
          CS<span>.</span>
        </p>

        <div className="notice__body">
          <svg className="notice__laptop" viewBox="0 0 64 44" aria-hidden="true">
            <rect x="10" y="4" width="44" height="29" rx="3" />
            <path d="M3 37h58l-3.5 4.5h-51z" />
            <path className="notice__laptop-line" d="M17 13h18M17 19h26M17 25h12" />
          </svg>
          <p className="notice__label">{MOBILE_NOTICE.label}</p>
          <h1 id="notice-heading" className="notice__heading">
            {MOBILE_NOTICE.heading}
            <span className="notice__dot">.</span>
          </h1>
          <p id="notice-lead" className="notice__lead">
            {MOBILE_NOTICE.lead}
          </p>

          <div className="notice__link">
            <span className="notice__site">{site}</span>
            <button type="button" className="notice__copy" onClick={handleCopy}>
              {copied ? MOBILE_NOTICE.copied : MOBILE_NOTICE.copy}
            </button>
          </div>
          <p className="notice__status" role="status">
            {copied ? MOBILE_NOTICE.copied : ''}
          </p>
        </div>

        <div className="notice__actions">
          <button type="button" className="notice__continue" onClick={handleContinue}>
            {MOBILE_NOTICE.continue}
            <svg viewBox="0 0 16 16" aria-hidden="true">
              <path d="M3 8h10M9 4l4 4-4 4" />
            </svg>
          </button>
          <p className="notice__footer">{MOBILE_NOTICE.footer}</p>
        </div>
      </div>
    </div>
  );
}
