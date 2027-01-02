import '@fontsource-variable/inter-tight';
import '@fontsource-variable/jetbrains-mono';
import { useEffect, useState, type MouseEvent } from 'react';
import { navigate } from '../../router/router';
import { RouteLink } from '../../router/RouteLink';
import { renderMarkdown } from './markdown';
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

type Body = { state: 'loading' } | { state: 'ready'; html: string } | { state: 'failed' };

/**
 * One post, from its entry in config/blogs.ts and its Markdown file: the
 * title, description, category, date and reading time, the text, then the
 * posts before and after it and a way back to all blogs. The same page
 * serves every post (/blogs/<slug>).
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

  // Links in the text to other pages of the site open in place.
  const onBodyClick = (event: MouseEvent<HTMLDivElement>) => {
    const link = (event.target as Element).closest('a');
    if (
      !link ||
      link.target ||
      event.button !== 0 ||
      event.metaKey ||
      event.ctrlKey ||
      event.shiftKey ||
      event.altKey
    )
      return;
    const url = new URL(link.href, window.location.href);
    if (url.origin !== window.location.origin) return;
    // A link to a heading on this page: the browser scrolls to it.
    if (url.pathname === window.location.pathname && url.hash) return;
    event.preventDefault();
    navigate(url.pathname + url.search + url.hash);
  };

  const back = (
    <RouteLink to="/blogs" className="post__back">
      <BackArrow />
      All blogs
    </RouteLink>
  );

  if (!post) {
    return (
      <main className="blog-page post" aria-labelledby="post-heading">
        <div className="post__inner">
          {back}
          <h1 id="post-heading" className="blog-page__heading post__missing-title">
            Blog not found<span className="blog-page__dot">.</span>
          </h1>
          <p className="blogs__lead">This post does not exist, or its address has changed.</p>
        </div>
      </main>
    );
  }

  const { previous, next } = neighbours(post);

  return (
    <main className="blog-page post" aria-labelledby="post-heading">
      <article className="post__inner">
        {back}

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
          <p className="post__meta">
            <time dateTime={post.date}>{formatDate(post.date)}</time>
            <span aria-hidden="true">·</span>
            <span>{readingTime(post.readingMinutes)}</span>
          </p>
        </header>

        {body.state === 'ready' && (
          <div className="post__body" onClick={onBodyClick} dangerouslySetInnerHTML={{ __html: body.html }} />
        )}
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
    </main>
  );
}
