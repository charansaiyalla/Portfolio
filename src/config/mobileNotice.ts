/**
 * The screen phone visitors see first (components/mobile-notice): the site
 * is made for a bigger screen, so it suggests a laptop and offers to carry
 * on here anyway.
 */
export const MOBILE_NOTICE = {
  label: 'Best on a laptop',
  heading: 'Made for a bigger screen',
  lead: 'This portfolio is full of 3D, WebGL and scroll animations. For the best experience, open it on a laptop or desktop.',
  /** The live site, shown and copied for opening on a laptop. */
  siteUrl: 'https://charansaiyalla-portfolio.vercel.app/',
  copy: 'Copy link',
  copied: 'Link copied',
  continue: 'Continue on mobile',
  footer: 'Charan Sai Yalla · Portfolio',
} as const;
