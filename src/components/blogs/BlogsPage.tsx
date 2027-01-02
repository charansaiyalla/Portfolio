import '@fontsource-variable/inter-tight';
import '@fontsource-variable/jetbrains-mono';
import { useEffect, useId, useMemo, useRef, useState, type CSSProperties } from 'react';
import { RouteLink } from '../../router/RouteLink';
import {
  categoryLabel,
  filterPosts,
  findFilter,
  FILTERS,
  formatDate,
  isSort,
  loadAllText,
  loadedText,
  partNumber,
  POSTS,
  readingTime,
  sortPosts,
  SORTS,
  type SortId,
} from './posts';
import { canContinue, useAllProgress } from './progress';
import { nextTheme, setReading, useDocumentTheme, useShownTheme } from './reading';
import { ThemeToggle } from './ThemeToggle';
import { ShortcutsHelp } from './ShortcutsHelp';
import { useShortcuts, type Shortcut } from './useShortcuts';
import { SortMenu } from './SortMenu';
import './blogs.css';

/** The search, the filter and the order live in the page's address
 *  (?q=&category=&sort=), so Back from a post returns to the same results,
 *  and they can be shared. */
function readParams() {
  const params = new URLSearchParams(window.location.search);
  const sort = params.get('sort');
  return {
    query: params.get('q') ?? '',
    category: findFilter(params.get('category'))?.id ?? null,
    sort: isSort(sort) ? sort : SORTS[0].id,
  };
}

function SearchIcon() {
  return (
    <svg viewBox="0 0 20 20" width="18" height="18" aria-hidden="true" focusable="false">
      <circle cx="8.75" cy="8.75" r="5.75" fill="none" stroke="currentColor" strokeWidth="1.6" />
      <path d="m13 13 4.25 4.25" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
    </svg>
  );
}

function ClearIcon() {
  return (
    <svg viewBox="0 0 16 16" width="14" height="14" aria-hidden="true" focusable="false">
      <path d="m4 4 8 8M12 4l-8 8" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
    </svg>
  );
}

/**
 * Technical Blogs: the heading, one search box, the filters (the series
 * with a filter of their own, then the categories that have posts), the
 * order, and the posts as cards. Search and filter work together: a card
 * shows when the chosen filter lets it through and every word of the
 * search is somewhere in the post. Each card opens its post (BlogPostPage).
 */
export default function BlogsPage() {
  const [{ query, category, sort }, setFilters] = useState(readParams);
  const searchRef = useRef<HTMLInputElement>(null);
  const searchId = useId();
  const theme = useShownTheme();
  useDocumentTheme(theme);
  const progress = useAllProgress();
  const readCount = POSTS.filter((post) => progress[post.slug]?.read).length;

  const shortcuts: Shortcut[] = [
    {
      keys: ['/'],
      label: 'Search',
      match: ['/'],
      run: () => {
        searchRef.current?.focus();
        searchRef.current?.select();
      },
    },
    {
      keys: ['t'],
      label: 'Next theme',
      match: ['t', 'T'],
      run: () => setReading({ theme: nextTheme(theme) }),
    },
  ];
  const help = useShortcuts(shortcuts);

  // Every post's text, so the search finds any word in a post. Fetched in
  // the background as the page opens (small files; opening a post is then
  // instant too); until then, the titles, descriptions and tags.
  const [texts, setTexts] = useState(loadedText);
  useEffect(() => {
    if (texts) return;
    let live = true;
    void loadAllText().then((loaded) => live && setTexts(loaded));
    return () => {
      live = false;
    };
  }, [texts]);

  const results = useMemo(
    () => sortPosts(filterPosts(POSTS, query, findFilter(category), texts), sort),
    [query, category, sort, texts],
  );

  // Kept in the address as they change (without a new history entry).
  useEffect(() => {
    const params = new URLSearchParams();
    if (query.trim()) params.set('q', query);
    if (category) params.set('category', category);
    if (sort !== SORTS[0].id) params.set('sort', sort);
    const search = params.toString();
    const url = `${window.location.pathname}${search ? `?${search}` : ''}`;
    if (url !== window.location.pathname + window.location.search) history.replaceState(history.state, '', url);
  }, [query, category, sort]);

  const setQuery = (value: string) => setFilters((current) => ({ ...current, query: value }));
  const setCategory = (value: string | null) => setFilters((current) => ({ ...current, category: value }));
  const setSort = (value: SortId) => setFilters((current) => ({ ...current, sort: value }));
  const clearSearch = () => {
    setQuery('');
    searchRef.current?.focus();
  };
  const filtered = query.trim() !== '' || category !== null;

  let status: string;
  if (POSTS.length === 0) status = '';
  else if (results.length === 0) status = 'No blogs found';
  else if (!filtered)
    status = `${results.length} ${results.length === 1 ? 'blog' : 'blogs'}${readCount ? ` · ${readCount} read` : ''}`;
  else status = `${results.length} of ${POSTS.length} ${POSTS.length === 1 ? 'blog' : 'blogs'}`;

  return (
    <main className="blog-page blogs" data-theme={theme} aria-labelledby="blogs-heading">
      <div className="blog-page__inner">
        <header className="blogs__header">
          <div className="blog-page__top">
            <p className="blog-page__label">
              <span className="blog-page__index">06</span>
              <span aria-hidden="true">/</span>
              BLOGS
            </p>
            <ThemeToggle />
          </div>
          <h1 id="blogs-heading" className="blog-page__heading">
            Technical Blogs<span className="blog-page__dot">.</span>
          </h1>
          <p className="blogs__lead">Notes, explanations, and learnings from my journey in technology.</p>
        </header>

        <div className="blogs__controls">
          <div className="blogs__search" role="search">
            <label htmlFor={searchId} className="blog-page__sr">
              Search blogs
            </label>
            <span className="blogs__search-icon">
              <SearchIcon />
            </span>
            <input
              ref={searchRef}
              id={searchId}
              className="blogs__search-input"
              type="search"
              placeholder="Search any word, topic or tag"
              autoComplete="off"
              spellCheck={false}
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              onKeyDown={(event) => {
                if (event.key === 'Escape' && query) {
                  event.preventDefault();
                  setQuery('');
                }
              }}
            />
            {query && (
              <button type="button" className="blogs__search-clear" aria-label="Clear search" onClick={clearSearch}>
                <ClearIcon />
              </button>
            )}
          </div>

          <div className="blogs__filters" role="group" aria-label="Filter blogs">
            {[{ id: null, label: 'All' }, ...FILTERS].map(({ id, label }) => (
              <button
                key={id ?? 'all'}
                type="button"
                className="blogs__filter"
                aria-pressed={category === id}
                onClick={() => setCategory(id)}
              >
                {label}
              </button>
            ))}
          </div>
        </div>

        <div className="blogs__bar">
          <p className="blogs__status" role="status">
            {status}
          </p>
          {POSTS.length > 1 && <SortMenu value={sort} onChange={setSort} />}
        </div>

        {results.length > 0 ? (
          <ul className="blogs__grid">
            {results.map((post, index) => {
              const number = partNumber(post);
              const saved = progress[post.slug];
              const continuing = canContinue(saved) && saved !== undefined;
              return (
                <li key={post.slug} className="blogs__item" style={{ '--i': Math.min(index, 8) } as CSSProperties}>
                  <RouteLink to={`/blogs/${post.slug}`} className="blog-card">
                    {/* "01 / BACKEND ENGINEERING", like the portfolio's section labels. */}
                    <span className="blog-card__label">
                      {number && post.series ? (
                        <>
                          <span className="blog-card__number" aria-hidden="true">
                            {number}
                          </span>
                          <span aria-hidden="true">/</span>
                          <span>
                            <span className="blog-page__sr">Part {post.series.part} of </span>
                            {post.series.title}
                          </span>
                        </>
                      ) : (
                        categoryLabel(post.category)
                      )}
                    </span>
                    <h2 className="blog-card__title">{post.title}</h2>
                    <p className="blog-card__description">{post.description}</p>
                    <span className="blog-card__meta">
                      {post.series && (
                        <>
                          <span className="blog-card__category">{categoryLabel(post.category)}</span>
                          <span aria-hidden="true">·</span>
                        </>
                      )}
                      <time dateTime={post.date}>{formatDate(post.date)}</time>
                      <span aria-hidden="true">·</span>
                      <span>{readingTime(post.readingMinutes)}</span>
                    </span>
                    {/* Where the reader is with it: read, or part-way. */}
                    {(saved?.read || continuing) && (
                      <span className="blog-card__progress" data-read={saved?.read || undefined}>
                        {continuing && saved ? (
                          <>
                            <span className="blog-card__bar" aria-hidden="true">
                              <span style={{ width: `${Math.round(saved.progress * 100)}%` }} />
                            </span>
                            Continue · {Math.round(saved.progress * 100)}%
                          </>
                        ) : (
                          <>✓ Read</>
                        )}
                      </span>
                    )}
                    <span className="blog-card__arrow" aria-hidden="true">
                      ↗
                    </span>
                  </RouteLink>
                </li>
              );
            })}
          </ul>
        ) : POSTS.length === 0 ? (
          <div className="blogs__empty">
            <p className="blogs__empty-title">The first posts are on their way.</p>
            <p className="blogs__empty-text">Check back soon for notes and explanations.</p>
          </div>
        ) : (
          <div className="blogs__empty">
            <p className="blogs__empty-title">
              No blogs match
              {query.trim() ? <> “{query.trim()}”</> : null}
              {category ? <> in {findFilter(category)?.label}</> : null}.
            </p>
            <p className="blogs__empty-text">Try other words, or look through every category.</p>
            <button
              type="button"
              className="blogs__reset"
              onClick={() => setFilters((current) => ({ ...current, query: '', category: null }))}
            >
              Clear search and filters
            </button>
          </div>
        )}
      </div>
      <ShortcutsHelp open={help.helpOpen} onClose={help.closeHelp} shortcuts={shortcuts} />
    </main>
  );
}
