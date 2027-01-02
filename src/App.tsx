import { lazy, Suspense, useEffect, useLayoutEffect, useState } from 'react';
import { IntroScreen } from './components/intro/IntroScreen';
import { MainScreen } from './components/main/MainScreen';
import { Navbar } from './components/navbar/Navbar';
import { ScrollProgress } from './components/progress/ScrollProgress';
import { useIntroAnimation } from './hooks/useIntroAnimation';
import { PageLoadBoundary } from './router/PageLoadBoundary';
import { parseRoute, setPagePreparer, takePendingScroll, usePathname } from './router/router';
import { initSmoothScroll, stopSmoothScroll } from './utils/smoothScroll';

/** The blog pages, each in its own chunk: the portfolio never loads them. */
const loadBlogsPage = () => import('./components/blogs/BlogsPage');
const loadBlogPostPage = () => import('./components/blogs/BlogPostPage');
const BlogsPage = lazy(loadBlogsPage);
const BlogPostPage = lazy(loadBlogPostPage);

// Before a page slides in, its code (and a post's text) is fetched, so it
// arrives whole rather than as an empty page that fills in.
setPagePreparer((pathname) => {
  const route = parseRoute(pathname);
  if (route.name === 'blogs') return loadBlogsPage();
  if (route.name === 'post') {
    return Promise.all([
      loadBlogPostPage(),
      import('./components/blogs/posts').then(({ preloadPost }) => preloadPost(route.slug)),
    ]);
  }
});

const SITE_TITLE = 'Charan Sai Yalla';

/** Scrolls to `top`, trying again for a moment while the page is still
 *  too short to get there (a post's text loading in). */
function scrollToRestored(top: number, tries = 0) {
  window.scrollTo({ top, behavior: 'instant' });
  if (Math.abs(window.scrollY - top) > 2 && tries < 90) requestAnimationFrame(() => scrollToRestored(top, tries + 1));
}

export default function App() {
  const pathname = usePathname();
  const route = parseRoute(pathname);
  const onHome = route.name === 'home';
  // The intro opens the portfolio only when the visit starts there; opened
  // on a blog page, the portfolio shows at once when reached.
  const [openedOnHome] = useState(() => route.name === 'home');
  const { phase, loadDuration, skipLoading, completeLoading } = useIntroAnimation(!openedOnHome);
  const introActive = phase !== 'done';
  const heroVisible = phase === 'revealing' || phase === 'done';
  // The portfolio is built the first time it is shown, then kept (hidden)
  // while the blogs are open, so coming back needs no rebuilding.
  const [portfolioBuilt, setPortfolioBuilt] = useState(onHome);
  if (onHome && !portfolioBuilt) setPortfolioBuilt(true);

  // Smooth scrolling for the whole page (wheel, keys, links, the gauge).
  useEffect(() => initSmoothScroll(), []);

  // After a page change: to the top, or back to where the page was left
  // (Back and Forward).
  useLayoutEffect(() => {
    // A glide on the old page does not carry on into the new one.
    stopSmoothScroll();
    const scroll = takePendingScroll();
    if (scroll === 'top') window.scrollTo({ top: 0, behavior: 'instant' });
    else if (scroll !== null) scrollToRestored(scroll);
  }, [pathname]);

  // A link from another page to a section of the portfolio ("/#about"):
  // once the portfolio is showing, it opens at that section.
  useLayoutEffect(() => {
    if (route.name !== 'home' || phase !== 'done' || !window.location.hash) return;
    const section = document.getElementById(decodeURIComponent(window.location.hash.slice(1)));
    history.replaceState(history.state, '', '/');
    if (!section) return;
    const padding = parseFloat(getComputedStyle(document.documentElement).scrollPaddingTop) || 0;
    window.scrollTo({ top: section.getBoundingClientRect().top + window.scrollY - padding, behavior: 'instant' });
  }, [route.name, phase]);

  useEffect(() => {
    if (route.name === 'home') document.title = SITE_TITLE;
    else if (route.name === 'blogs') document.title = `Technical Blogs | ${SITE_TITLE}`;
    // A post's page sets its own title.
  }, [route.name]);

  return (
    <>
      {/* Slides in as the intro splits open. */}
      <Navbar visible={heroVisible} route={route} />
      {portfolioBuilt && (
        // Mounted underneath from the start so the intro can reveal it.
        <MainScreen inert={introActive || !onHome} revealed={heroVisible} hidden={!onHome} />
      )}
      {!onHome && (
        <PageLoadBoundary>
          <Suspense fallback={<div className="page-loading" />}>
            {route.name === 'blogs' ? <BlogsPage /> : <BlogPostPage key={route.slug} slug={route.slug} />}
          </Suspense>
        </PageLoadBoundary>
      )}
      <ScrollProgress key={pathname} visible={heroVisible} />
      {introActive && (
        <IntroScreen phase={phase} loadDuration={loadDuration} skipLoading={skipLoading} onLoaded={completeLoading} />
      )}
    </>
  );
}
