/** Phones: narrow screens, or touch screens held sideways. */
const PHONE_QUERY = '(max-width: 767px), (pointer: coarse) and (max-height: 500px)';
/** Set once the visitor has chosen to carry on, for the rest of the session. */
const SEEN_KEY = 'portfolio-mobile-notice-seen';

/** Whether to show the phone notice: on a phone, once per browser session. */
export function shouldShowMobileNotice(): boolean {
  if (typeof window === 'undefined' || !window.matchMedia(PHONE_QUERY).matches) return false;
  try {
    return sessionStorage.getItem(SEEN_KEY) !== '1';
  } catch {
    return true;
  }
}

/** Remembers, for this session, that the visitor chose to carry on. */
export function markMobileNoticeSeen(): void {
  try {
    sessionStorage.setItem(SEEN_KEY, '1');
  } catch {
    // Storage unavailable: the notice simply shows again next time.
  }
}
