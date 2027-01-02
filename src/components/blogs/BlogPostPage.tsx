import '@fontsource-variable/inter-tight';
import '@fontsource-variable/jetbrains-mono';
// The serif for reading; its files load only once it is chosen.
import '@fontsource-variable/literata';
import '@fontsource-variable/atkinson-hyperlegible-next';
import { useEffect, useRef, useState, type CSSProperties, type MouseEvent, type RefObject } from 'react';
import { navigate } from '../../router/router';
import { RouteLink } from '../../router/RouteLink';
import { smoothScrollTo } from '../../utils/smoothScroll';
import { ImageViewer, type ViewedImage } from './ImageViewer';
import { renderMarkdown } from './markdown';
import { canContinue, recordProgress, savedProgress, useAllProgress } from './progress';
import { ReaderDock } from './ReaderDock';
import { ReadingMenu } from './ReadingMenu';
import { nextTheme, setReading, SIZES, THEMES, useDocumentTheme, useReading, useShownTheme } from './reading';
import { goToSection } from './sections';
import { ShortcutsHelp } from './ShortcutsHelp';
import { TableOfContents } from './TableOfContents';
import { useShortcuts, type Shortcut } from './useShortcuts';
import {
  categoryLabel,
  findPost,
  formatDate,
  loadedMarkdown,
  loadMarkdown,
  neighbours,
  partNumber,
  readingTime,
} from './posts';
import './blogs.css';
import './post.css';

const SITE_TITLE = 'Charan Sai Yalla';

function BackArrow() {
  return (
    <svg viewBox="0 0 16 16" width="14" height="14" aria-hidden="true" focusable="false">
      <path
        d="M13 8H3.5M7.5 3.5 3 8l4.5 4.5"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.6"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

/**
 * Focus mode: marks the block of the text (a paragraph, a list, a heading)
 * at the reading line, a little above the middle of the screen, as the one
 * being read (data-reading); the styles dim the rest. Follows the scroll.
 *
 * The last blocks never scroll up that far (the page ends first), so over
 * the last stretch of the page the line moves down with the scroll, and at
 * the very end it is on the last block.
 */
function useReadingLine(bodyRef: RefObject<HTMLDivElement | null>, enabled: boolean, html: string | null) {
  useEffect(() => {
    const body = bodyRef.current;
    if (!enabled || !body || html === null) return;
    let current: Element | null = null;
    let frame = 0;

    const update = () => {
      frame = 0;
      const blocks = body.children;
      const last = blocks[blocks.length - 1];
      if (!last) return;
      const height = window.innerHeight;
      let line = height * 0.4;
      // How far the page can still scroll, and where the last block's middle
      // will be on screen once it has.
      const left = Math.max(0, document.documentElement.scrollHeight - window.scrollY - height);
      const lastRect = last.getBoundingClientRect();
      const lastAtEnd = (lastRect.top + lastRect.bottom) / 2 - left;
      const stretch = height * 0.6;
      if (lastAtEnd > line && left < stretch) {
        line += (lastAtEnd - line) * (1 - left / stretch);
      }
      let best: Element | null = null;
      let bestDistance = Infinity;
      for (const block of blocks) {
        const { top, bottom } = block.getBoundingClientRect();
        const distance = line < top ? top - line : line > bottom ? line - bottom : 0;
        if (distance < bestDistance) {
          best = block;
          bestDistance = distance;
        }
        // The blocks run down the page: past the line, none comes closer.
        if (top > line) break;
      }
      if (best === current) return;
      current?.removeAttribute('data-reading');
      best?.setAttribute('data-reading', '');
      current = best;
    };
    const schedule = () => {
      if (!frame) frame = requestAnimationFrame(update);
    };

    update();
    window.addEventListener('scroll', schedule, { passive: true });
    window.addEventListener('resize', schedule);
    // The text changing size (the reader's settings, fonts arriving).
    const resize = new ResizeObserver(schedule);
    resize.observe(body);
    return () => {
      cancelAnimationFrame(frame);
      resize.disconnect();
      window.removeEventListener('scroll', schedule);
      window.removeEventListener('resize', schedule);
      current?.removeAttribute('data-reading');
    };
  }, [bodyRef, enabled, html]);
}

/**
 * How far into the text the reader is (0 to 1): the share of it above the
 * middle of the screen, or all of it at the page's end. Saved for the
 * listing's "Continue" and "Read" (progress.ts) once the reader scrolls.
 */
function useReadProgress(bodyRef: RefObject<HTMLDivElement | null>, slug: string, html: string | null) {
  const [state, setState] = useState({ fraction: 0, started: false });

  useEffect(() => {
    const body = bodyRef.current;
    if (!body || html === null) return;
    let frame = 0;
    // Only scrolling counts: opening a post at its top saves nothing.
    const openedAt = performance.now();
    const measure = (save: boolean) => {
      frame = 0;
      // Leaving the post (the address already changed; the text hidden or
      // taken off the page while the next page is drawn): nothing to measure.
      if (!body.isConnected || window.location.pathname !== `/blogs/${slug}`) return;
      const { top, height } = body.getBoundingClientRect();
      if (height === 0) return;
      const screen = window.innerHeight;
      const left = document.documentElement.scrollHeight - window.scrollY - screen;
      const fraction = left < 4 ? 1 : Math.min(1, Math.max(0, (screen * 0.5 - top) / Math.max(height, 1)));
      const started = top < screen * 0.6;
      setState((current) =>
        Math.abs(current.fraction - fraction) < 0.004 && current.started === started ? current : { fraction, started },
      );
      if (save && performance.now() - openedAt > 800) recordProgress(slug, fraction);
    };
    const schedule = () => {
      if (!frame) frame = requestAnimationFrame(() => measure(true));
    };
    measure(false);
    window.addEventListener('scroll', schedule, { passive: true });
    const resize = new ResizeObserver(() => measure(false));
    resize.observe(body);
    return () => {
      cancelAnimationFrame(frame);
      resize.disconnect();
      window.removeEventListener('scroll', schedule);
    };
  }, [bodyRef, slug, html]);

  return state;
}

/** Copies text, where the browser allows. */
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
    const copied = document.execCommand('copy');
    field.remove();
    return copied;
  }
}

type Body = { state: 'loading' } | { state: 'ready'; html: string } | { state: 'failed' };

/**
 * One post, from its entry in config/blogs.ts and its Markdown file: the
 * title, description, category, date and reading time, its sections, the
 * text, then the posts before and after it and a way back to all blogs.
 * The same page serves every post (/blogs/<slug>). While reading: the
 * time left, Continue where you left off, a larger view of the images,
 * Copy on code, and keyboard shortcuts ("?").
 */
export default function BlogPostPage({ slug }: { slug: string }) {
  const post = findPost(slug);
  const number = post ? partNumber(post) : null;
  // Usually fetched already, before the page slid in: shown at once.
  const [body, setBody] = useState<Body>(() => {
    const source = post ? loadedMarkdown(post) : undefined;
    return source === undefined ? { state: 'loading' } : { state: 'ready', html: renderMarkdown(source) };
  });
  const [attempt, setAttempt] = useState(0);
  const html = body.state === 'ready' ? body.html : null;
  const reading = useReading();
  const theme = useShownTheme();
  useDocumentTheme(theme);
  const bodyRef = useRef<HTMLDivElement>(null);
  useReadingLine(bodyRef, reading.focus === 'on', html);
  // The reader's settings (ReadingMenu): text size, font, width, spacing,
  // alignment and focus mode.
  const readingProps = {
    'data-theme': theme,
    'data-font': reading.font,
    'data-width': reading.width,
    'data-spacing': reading.spacing,
    'data-align': reading.align,
    'data-focus': reading.focus === 'on' || undefined,
    style: { '--post-scale': SIZES[reading.size] } as CSSProperties,
  };

  const { fraction, started } = useReadProgress(bodyRef, slug, post ? html : null);
  const allProgress = useAllProgress();
  const alreadyRead = allProgress[slug]?.read === true;
  // Where the reader left off last time, offered once.
  const [resume, setResume] = useState(() => {
    const saved = savedProgress(slug);
    return canContinue(saved) && !window.location.hash ? saved : undefined;
  });
  const [image, setImage] = useState<ViewedImage | null>(null);
  const [toast, setToast] = useState<{ text: string; id: number } | null>(null);
  const [contentsSignal, setContentsSignal] = useState(0);

  useEffect(() => {
    const title = post ? `${number ? `${number}. ` : ''}${post.title}` : 'Blog not found';
    document.title = `${title} | ${SITE_TITLE}`;
  }, [post, number]);

  useEffect(() => {
    if (!post || (attempt === 0 && loadedMarkdown(post) !== undefined)) return;
    let cancelled = false;
    loadMarkdown(post).then(
      (source) => {
        if (!cancelled) setBody({ state: 'ready', html: renderMarkdown(source) });
      },
      () => {
        if (!cancelled) setBody({ state: 'failed' });
      },
    );
    return () => {
      cancelled = true;
    };
  }, [post, attempt]);

  // Opened at a section (a shared link, /blogs/<slug>#<section>): there.
  useEffect(() => {
    if (html === null || !window.location.hash) return;
    const heading = document.getElementById(decodeURIComponent(window.location.hash.slice(1)));
    if (heading && bodyRef.current?.contains(heading)) heading.scrollIntoView({ block: 'start', behavior: 'instant' });
  }, [html]);

  // The offer to continue goes once the reader is on their way.
  useEffect(() => {
    if (!resume) return;
    const onScroll = () => {
      const element = bodyRef.current;
      if (!element) return;
      const { top, height } = element.getBoundingClientRect();
      if ((window.innerHeight * 0.5 - top) / Math.max(height, 1) > Math.min(resume.progress, 0.1)) setResume(undefined);
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, [resume]);

  useEffect(() => {
    if (!toast) return;
    const timer = window.setTimeout(() => setToast(null), 2200);
    return () => window.clearTimeout(timer);
  }, [toast]);

  const showToast = (text: string) => setToast({ text, id: Date.now() });

  const continueReading = () => {
    const element = bodyRef.current;
    if (!element || !resume) return;
    const { top, height } = element.getBoundingClientRect();
    smoothScrollTo(window.scrollY + top + resume.progress * height - window.innerHeight * 0.5);
    setResume(undefined);
  };

  const onBodyClick = (event: MouseEvent<HTMLDivElement>) => {
    const target = event.target as Element;

    // Copy on a code block.
    const copy = target.closest<HTMLButtonElement>('.post__code-copy');
    if (copy) {
      const code = copy.closest('.post__code')?.querySelector('pre')?.textContent ?? '';
      void copyText(code).then((copied) => {
        copy.textContent = copied ? 'Copied' : 'Press Ctrl+C';
        copy.toggleAttribute('data-copied', copied);
        window.setTimeout(() => {
          copy.textContent = 'Copy';
          copy.removeAttribute('data-copied');
        }, 1800);
      });
      return;
    }

    // An image: larger.
    const picture = target.closest('.post__image')?.querySelector('img');
    if (picture) {
      setImage({ src: picture.currentSrc || picture.src, alt: picture.alt });
      return;
    }

    const link = target.closest('a');
    if (!link || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;

    // The "#" beside a heading: goes there and copies the link to it.
    if (link.classList.contains('post__anchor')) {
      event.preventDefault();
      const id = link.getAttribute('href')?.slice(1) ?? '';
      goToSection(id);
      void copyText(window.location.href).then((copied) =>
        showToast(copied ? 'Link to this section copied' : 'The link to this section is in the address bar'),
      );
      return;
    }

    // Links in the text to other pages of the site open in place.
    if (link.target) return;
    const url = new URL(link.href, window.location.href);
    if (url.origin !== window.location.origin) return;
    if (url.pathname === window.location.pathname && url.hash) {
      event.preventDefault();
      goToSection(decodeURIComponent(url.hash.slice(1)));
      return;
    }
    event.preventDefault();
    navigate(url.pathname + url.search + url.hash);
  };

  const { previous, next } = post ? neighbours(post) : {};

  // Arrow keys stay with a box that scrolls sideways (code, tables).
  const inScrollBox = () => document.activeElement?.closest('pre, .post__table') != null;
  const cycleTheme = () => {
    const upcoming = nextTheme(theme);
    setReading({ theme: upcoming });
    showToast(`Theme: ${THEMES.find((item) => item.id === upcoming)?.label}`);
  };
  const shortcuts: Shortcut[] = [
    ...(previous
      ? [
          {
            keys: ['←'],
            label: 'Previous part',
            match: ['ArrowLeft'],
            run: () => (inScrollBox() ? false : navigate(`/blogs/${previous.slug}`, 'back')),
          },
        ]
      : []),
    ...(next
      ? [
          {
            keys: ['→'],
            label: 'Next part',
            match: ['ArrowRight'],
            run: () => (inScrollBox() ? false : navigate(`/blogs/${next.slug}`, 'forward')),
          },
        ]
      : []),
    { keys: ['b'], label: 'All blogs', match: ['b', 'B'], run: () => navigate('/blogs', 'back') },
    { keys: ['c'], label: 'Contents', match: ['c', 'C'], run: () => setContentsSignal((value) => value + 1) },
    {
      keys: ['f'],
      label: 'Focus mode on or off',
      match: ['f', 'F'],
      run: () => {
        const on = reading.focus !== 'on';
        setReading({ focus: on ? 'on' : 'off' });
        showToast(on ? 'Focus mode on' : 'Focus mode off');
      },
    },
    { keys: ['t'], label: 'Next theme', match: ['t', 'T'], run: cycleTheme },
    {
      keys: ['+', '−'],
      label: 'Larger or smaller text',
      match: [],
      run: () => undefined,
    },
  ];
  // "+" and "-" each do their own thing; listed as one line above.
  const sizeShortcuts: Shortcut[] = [
    {
      keys: ['+'],
      label: 'Larger text',
      match: ['+', '='],
      run: () => setReading({ size: Math.min(reading.size + 1, SIZES.length - 1) }),
    },
    { keys: ['-'], label: 'Smaller text', match: ['-', '_'], run: () => setReading({ size: Math.max(reading.size - 1, 0) }) },
  ];
  const help = useShortcuts(post ? [...sizeShortcuts, ...shortcuts] : []);

  const back = (
    <RouteLink to="/blogs" className="post__back">
      <BackArrow />
      All blogs
    </RouteLink>
  );

  const top = (
    <div className="blog-page__top">
      {back}
      <ReadingMenu full={Boolean(post)} onShortcuts={post ? help.openHelp : undefined} />
    </div>
  );

  if (!post) {
    return (
      <main className="blog-page post" {...readingProps} aria-labelledby="post-heading">
        <div className="post__inner">
          {top}
          <h1 id="post-heading" className="blog-page__heading post__missing-title">
            Blog not found<span className="blog-page__dot">.</span>
          </h1>
          <p className="blogs__lead">This post does not exist, or its address has changed.</p>
        </div>
      </main>
    );
  }

  return (
    <main className="blog-page post" {...readingProps} aria-labelledby="post-heading">
      <article className="post__inner">
        {top}

        <header className="post__header">
          <p className="post__category">
            {categoryLabel(post.category)}
            {post.series && (
              <>
                <span aria-hidden="true"> · </span>
                <span className="post__series">
                  {post.series.title} · {number} of {String(post.series.parts).padStart(2, '0')}
                </span>
              </>
            )}
          </p>
          <h1 id="post-heading" className="post__title">
            {number && <span className="post__number">{number}. </span>}
            {post.title}
          </h1>
          <p className="post__description">{post.description}</p>
          <div className="post__meta">
            <time dateTime={post.date}>{formatDate(post.date)}</time>
            <span aria-hidden="true">·</span>
            <span>{readingTime(post.readingMinutes)}</span>
            {alreadyRead && (
              <>
                <span aria-hidden="true">·</span>
                <span className="post__read">✓ Read</span>
              </>
            )}
          </div>
        </header>

        {resume && html !== null && (
          <div className="post__resume" role="status">
            <p className="post__resume-text">
              You were {Math.round(resume.progress * 100)}% through this post.
            </p>
            <button type="button" className="post__resume-button" onClick={continueReading}>
              Continue reading
            </button>
            <button
              type="button"
              className="post__resume-close"
              aria-label="Start from the top instead"
              onClick={() => setResume(undefined)}
            >
              <svg viewBox="0 0 16 16" width="13" height="13" aria-hidden="true" focusable="false">
                <path d="m4 4 8 8M12 4l-8 8" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" />
              </svg>
            </button>
          </div>
        )}

        <div className="post__main">
          <TableOfContents html={html} openSignal={contentsSignal} />
          {body.state === 'ready' && (
            <div
              ref={bodyRef}
              className="post__body"
              onClick={onBodyClick}
              dangerouslySetInnerHTML={{ __html: body.html }}
            />
          )}
        </div>
        {body.state === 'loading' && (
          <div className="post__loading" role="status">
            <span className="blog-page__sr">Loading the post</span>
          </div>
        )}
        {body.state === 'failed' && (
          <div className="blogs__empty post__failed" role="alert">
            <p className="blogs__empty-title">This post could not be loaded.</p>
            <p className="blogs__empty-text">Check your connection and try again.</p>
            <button
              type="button"
              className="blogs__reset"
              onClick={() => {
                setBody({ state: 'loading' });
                setAttempt((value) => value + 1);
              }}
            >
              Try again
            </button>
          </div>
        )}

        {(previous || next) && (
          <nav className="post__pager" aria-label="More blogs">
            {previous ? (
              <RouteLink to={`/blogs/${previous.slug}`} className="post__pager-link" rel="prev" direction="back">
                <span className="post__pager-label">← Previous</span>
                <span className="post__pager-title">
                  {partNumber(previous) && `${partNumber(previous)}. `}
                  {previous.title}
                </span>
              </RouteLink>
            ) : (
              <span aria-hidden="true" />
            )}
            {next ? (
              <RouteLink
                to={`/blogs/${next.slug}`}
                className="post__pager-link post__pager-link--next"
                rel="next"
                direction="forward"
              >
                <span className="post__pager-label">Next →</span>
                <span className="post__pager-title">
                  {partNumber(next) && `${partNumber(next)}. `}
                  {next.title}
                </span>
              </RouteLink>
            ) : (
              <span aria-hidden="true" />
            )}
          </nav>
        )}

        <div className="post__footer">{back}</div>
      </article>

      {html !== null && (
        <ReaderDock visible={started} minutes={post.readingMinutes} fraction={fraction} />
      )}
      <div className="post__toast" role="status" aria-live="polite">
        {toast && (
          <span key={toast.id} className="post__toast-text">
            {toast.text}
          </span>
        )}
      </div>
      <ImageViewer image={image} onClose={() => setImage(null)} />
      <ShortcutsHelp open={help.helpOpen} onClose={help.closeHelp} shortcuts={shortcuts} />
    </main>
  );
}
