import { BLOG_CATEGORIES, BLOG_SERIES, BLOGS, type BlogMeta } from '../../config/blogs';

/**
 * The published posts and what the pages need to know about them. Each
 * Markdown file is its own small chunk, fetched only when its post is
 * opened, so the listing loads no post text at all.
 */

const FILES = import.meta.glob<string>(['../../content/blogs/**/*.md', '!**/README.md'], {
  query: '?raw',
  import: 'default',
});

const fileKey = (file: string) => `../../content/blogs/${file.replace(/^\/+/, '')}`;

const seriesRank = (post: BlogMeta) => {
  const rank = BLOG_SERIES.findIndex((series) => series.id === post.series?.id);
  return rank === -1 ? BLOG_SERIES.length : rank;
};

/**
 * The published posts (listed in config/blogs.ts, with a Markdown file), as
 * the Blogs page shows them: each series in the order of BLOG_SERIES, its
 * parts 01, 02, ...; then the posts on their own, newest first.
 */
export const POSTS: readonly BlogMeta[] = BLOGS.map((post, index) => ({ post, index }))
  .filter(({ post }) => {
    if (FILES[fileKey(post.file)]) return true;
    if (import.meta.env.DEV) console.warn(`Blog "${post.slug}" is left out: no file src/content/blogs/${post.file}`);
    return false;
  })
  .sort((a, b) => {
    const rank = seriesRank(a.post) - seriesRank(b.post);
    if (rank) return rank;
    if (a.post.series && b.post.series) return a.post.series.part - b.post.series.part;
    if (a.post.date !== b.post.date) return a.post.date > b.post.date ? -1 : 1;
    return a.index - b.index;
  })
  .map(({ post }) => post);

export function findPost(slug: string): BlogMeta | undefined {
  return POSTS.find((post) => post.slug === slug);
}

/**
 * The posts before and after this one: the previous and next published
 * parts of its series, or for a post on its own, the older and newer posts
 * on their own.
 */
export function neighbours(post: BlogMeta): { previous?: BlogMeta; next?: BlogMeta } {
  if (post.series) {
    const parts = POSTS.filter((other) => other.series?.id === post.series?.id);
    const index = parts.indexOf(post);
    return { previous: parts[index - 1], next: parts[index + 1] };
  }
  // Newest first, so the older post comes after it.
  const single = POSTS.filter((other) => !other.series);
  const index = single.indexOf(post);
  return { previous: single[index + 1], next: single[index - 1] };
}

/** Posts' Markdown once fetched, so a post opened again (or fetched before
 *  its page slides in) shows at once. */
const loaded = new Map<string, string>();

/** The post's Markdown text. */
export function loadMarkdown(post: BlogMeta): Promise<string> {
  const cached = loaded.get(post.slug);
  if (cached !== undefined) return Promise.resolve(cached);
  const load = FILES[fileKey(post.file)];
  if (!load) return Promise.reject(new Error(`No file for ${post.slug}`));
  return load().then((text) => {
    loaded.set(post.slug, text);
    return text;
  });
}

/** The post's Markdown, if it has already been fetched. */
export const loadedMarkdown = (post: BlogMeta): string | undefined => loaded.get(post.slug);

/** Fetches a post's Markdown ahead of showing it (router/router.ts). */
export function preloadPost(slug: string): Promise<unknown> {
  const post = findPost(slug);
  return post ? loadMarkdown(post) : Promise.resolve();
}

/** The words of a post's Markdown, without its marks (#, **, |, links'
 *  addresses), ready to search. */
function searchableText(markdown: string) {
  return normalise(
    markdown
      .replace(/!?\[([^\]]*)\]\([^)]*\)/g, '$1')
      .replace(/[#*`>|~]+/g, ' ')
      .replace(/\s+/g, ' '),
  );
}

/** Every published post's text, for the search: slug → searchable text. */
let allText: Map<string, string> | null = null;
let allTextLoading: Promise<Map<string, string>> | null = null;

/** Fetches every published post's text for the search (once). */
export function loadAllText(): Promise<Map<string, string>> {
  allTextLoading ??= Promise.all(
    POSTS.map((post) =>
      loadMarkdown(post).then(
        (markdown) => [post.slug, searchableText(markdown)] as const,
        () => [post.slug, ''] as const,
      ),
    ),
  ).then((entries) => (allText = new Map(entries)));
  return allTextLoading;
}

/** The posts' text, if fetched already. */
export const loadedText = () => allText;

export function categoryLabel(id: string): string {
  return BLOG_CATEGORIES.find((category) => category.id === id)?.label ?? id;
}

/** "01", "02", ... : a part's number within its series. */
export const partNumber = (post: BlogMeta) => (post.series ? String(post.series.part).padStart(2, '0') : null);

/**
 * The filters after "All": the series that have a filter of their own, then
 * the categories; only those with at least one published post, so a
 * category appears with its first post. `id` is what the page's address
 * keeps (?category=).
 */
export interface BlogFilter {
  id: string;
  label: string;
  matches: (post: BlogMeta) => boolean;
}

export const FILTERS: readonly BlogFilter[] = [
  ...BLOG_SERIES.filter((series) => series.filter).map((series) => ({
    id: series.id,
    label: series.title,
    matches: (post: BlogMeta) => post.series?.id === series.id,
  })),
  ...BLOG_CATEGORIES.map((category) => ({
    id: category.id as string,
    label: category.label as string,
    matches: (post: BlogMeta) => post.category === category.id,
  })),
].filter((filter) => POSTS.some(filter.matches));

/** The orders the listing can show the posts in (?sort=); the first is the
 *  default. */
export const SORTS = [
  { id: 'series', label: 'Series order' },
  { id: 'newest', label: 'Newest first' },
  { id: 'oldest', label: 'Oldest first' },
] as const;

export type SortId = (typeof SORTS)[number]['id'];

export const isSort = (id: string | null): id is SortId => SORTS.some((sort) => sort.id === id);

/** Publication order: by date, then by when the post was added to BLOGS. */
const published = (a: BlogMeta, b: BlogMeta) =>
  a.date !== b.date ? (a.date < b.date ? -1 : 1) : BLOGS.indexOf(a) - BLOGS.indexOf(b);

/** The posts in the chosen order. Series order: each series' parts in
 *  order, as POSTS lists them. */
export function sortPosts(posts: readonly BlogMeta[], sort: SortId): BlogMeta[] {
  if (sort === 'oldest') return [...posts].sort(published);
  if (sort === 'newest') return [...posts].sort((a, b) => published(b, a));
  return [...posts];
}

export const findFilter = (id: string | null) => FILTERS.find((filter) => filter.id === id);

const normalise = (text: string) =>
  text
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '');

/**
 * The posts the filter lets through (all, for none) that match the search:
 * every word of it must appear somewhere in the post: its title,
 * description, tags or text (`texts`, once fetched).
 */
export function filterPosts(
  posts: readonly BlogMeta[],
  query: string,
  filter: BlogFilter | undefined,
  texts: Map<string, string> | null,
): BlogMeta[] {
  const words = normalise(query).split(/\s+/).filter(Boolean);
  return posts.filter((post) => {
    if (filter && !filter.matches(post)) return false;
    if (words.length === 0) return true;
    const text = `${normalise([post.title, post.description, ...post.tags].join(' '))} ${texts?.get(post.slug) ?? ''}`;
    return words.every((word) => text.includes(word));
  });
}

const DATE_FORMAT = new Intl.DateTimeFormat('en', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' });

/** "12 Jan 2026" style, from YYYY-MM-DD. */
export function formatDate(date: string): string {
  const parsed = new Date(`${date}T00:00:00Z`);
  return Number.isNaN(parsed.getTime()) ? date : DATE_FORMAT.format(parsed);
}

export const readingTime = (minutes: number) => `${Math.max(1, Math.round(minutes))} min read`;
