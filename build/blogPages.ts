import { existsSync } from 'node:fs';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
import path from 'node:path';
import { Resvg } from '@resvg/resvg-js';
import satori from 'satori';
import type { Plugin, ResolvedConfig } from 'vite';
import { decompress } from 'wawoff2';
import { BLOGS, type BlogMeta } from '../src/config/blogs.ts';
import { SITE_NAME, SITE_URL } from '../src/config/site.ts';

/* ---------------------------------------------------------------------------
   After each build: a page for each blog post (and the Blogs page) with its
   own title, description and preview picture, so a shared link shows the
   post (LinkedIn, WhatsApp, X, Slack...), plus the sitemap and robots.txt
   that point search engines at every post. The pages are the site's own
   index.html with a different <head>; the app is the same.
   vercel.json sends /blogs/<slug> to its page (dist/blogs/<slug>/index.html).
   ------------------------------------------------------------------------ */

const require = createRequire(import.meta.url);
const CONTENT = path.resolve(import.meta.dirname, '../src/content/blogs');

interface Page {
  /** The page's path, e.g. /blogs/understanding-rag. */
  path: string;
  title: string;
  description: string;
  type: 'website' | 'article';
  /** The preview picture, under /og/. */
  image: string;
  imageAlt: string;
  date?: string;
}

const escapeHtml = (value: string) =>
  value.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

const number = (post: BlogMeta) => (post.series ? String(post.series.part).padStart(2, '0') : null);
const fullTitle = (post: BlogMeta) => `${number(post) ? `${number(post)}. ` : ''}${post.title}`;

/** The posts that are on the site: listed, with their Markdown file. */
const published = () => BLOGS.filter((post) => existsSync(path.join(CONTENT, post.file)));

/* ---- The <head> of each page --------------------------------------------- */

function head(page: Page): string {
  const url = `${SITE_URL}${page.path}`;
  const image = `${SITE_URL}${page.image}`;
  const tags = [
    `<title>${escapeHtml(page.title)}</title>`,
    `<meta name="description" content="${escapeHtml(page.description)}" />`,
    `<link rel="canonical" href="${url}" />`,
    `<meta property="og:type" content="${page.type}" />`,
    `<meta property="og:site_name" content="${escapeHtml(SITE_NAME)}" />`,
    `<meta property="og:title" content="${escapeHtml(page.title)}" />`,
    `<meta property="og:description" content="${escapeHtml(page.description)}" />`,
    `<meta property="og:url" content="${url}" />`,
    `<meta property="og:image" content="${image}" />`,
    `<meta property="og:image:width" content="1200" />`,
    `<meta property="og:image:height" content="630" />`,
    `<meta property="og:image:alt" content="${escapeHtml(page.imageAlt)}" />`,
    `<meta name="twitter:card" content="summary_large_image" />`,
    `<meta name="twitter:title" content="${escapeHtml(page.title)}" />`,
    `<meta name="twitter:description" content="${escapeHtml(page.description)}" />`,
    `<meta name="twitter:image" content="${image}" />`,
  ];
  if (page.date) {
    tags.push(`<meta property="article:published_time" content="${page.date}" />`);
    tags.push(`<meta property="article:author" content="${escapeHtml(SITE_NAME)}" />`);
  }
  return tags.map((tag) => `    ${tag}`).join('\n');
}

/** index.html with the page's own <head> tags in place of the site's. */
function withHead(template: string, page: Page): string {
  const stripped = template
    .replace(/\s*<title>[\s\S]*?<\/title>/, '')
    .replace(/\s*<meta name="description"[^>]*>/, '');
  return stripped.replace(/(\s*)<\/head>/, `\n${head(page)}$1</head>`);
}

/* ---- The preview pictures (1200 × 630) ----------------------------------- */

type Node = { type: string; props: Record<string, unknown> };
const h = (type: string, style: Record<string, unknown>, ...children: (Node | string)[]): Node => ({
  type,
  props: { style, children: children.length === 1 ? children[0] : children },
});

async function font(file: string): Promise<Buffer> {
  const woff2 = await readFile(require.resolve(file));
  return Buffer.from(await decompress(woff2));
}

async function loadFonts() {
  const [regular, semibold, mono] = await Promise.all([
    font('@fontsource/inter-tight/files/inter-tight-latin-400-normal.woff2'),
    font('@fontsource/inter-tight/files/inter-tight-latin-600-normal.woff2'),
    font('@fontsource/jetbrains-mono/files/jetbrains-mono-latin-500-normal.woff2'),
  ]);
  return [
    { name: 'Inter Tight', data: regular, weight: 400 as const, style: 'normal' as const },
    { name: 'Inter Tight', data: semibold, weight: 600 as const, style: 'normal' as const },
    { name: 'JetBrains Mono', data: mono, weight: 500 as const, style: 'normal' as const },
  ];
}

const INK = '#110c0a';
const WHITE = '#f6f2ee';
const MUTED = '#a39a92';
const ACCENT = '#ff5a1f';

/** Cut at a word, with "…", past `max` characters. */
const clip = (text: string, max: number) =>
  text.length <= max ? text : `${text.slice(0, text.lastIndexOf(' ', max)).replace(/[,.;:]$/, '')}…`;

interface Card {
  /** Above the title, in the accent: "AI FUNDAMENTALS · 05 OF 13". */
  label: string;
  title: string;
  description: string;
  footer: string;
}

const WIDTH = 1200;
const HEIGHT = 630;
const PAD_X = 72;
const INNER = WIDTH - 2 * PAD_X;

function card({ label, title, description, footer }: Card): Node {
  const size = title.length > 90 ? 52 : title.length > 60 ? 58 : 68;
  return h(
    'div',
    {
      width: WIDTH,
      height: HEIGHT,
      boxSizing: 'border-box',
      display: 'flex',
      flexDirection: 'column',
      justifyContent: 'space-between',
      padding: '64px 72px 56px',
      background: INK,
      color: WHITE,
      fontFamily: 'Inter Tight',
      borderBottom: `10px solid ${ACCENT}`,
    },
    h(
      'div',
      { display: 'flex', width: INNER, justifyContent: 'space-between', alignItems: 'center' },
      h('div', { display: 'flex', fontSize: 40, fontWeight: 600, letterSpacing: -1 }, 'CS', h('span', { color: ACCENT }, '.')),
      h('div', { display: 'flex', fontFamily: 'JetBrains Mono', fontSize: 18, color: MUTED, letterSpacing: 3 }, 'TECHNICAL BLOGS'),
    ),
    h(
      'div',
      { display: 'flex', flexDirection: 'column', width: INNER },
      h('div', { display: 'flex', fontFamily: 'JetBrains Mono', fontSize: 22, color: ACCENT, letterSpacing: 3 }, label),
      h(
        'div',
        { display: 'flex', width: INNER, marginTop: 22, fontSize: size, fontWeight: 600, lineHeight: 1.1, letterSpacing: -2 },
        clip(title, 120),
      ),
      h(
        'div',
        { display: 'flex', width: INNER, marginTop: 22, fontSize: 27, lineHeight: 1.4, color: MUTED },
        clip(description, 170),
      ),
    ),
    h(
      'div',
      { display: 'flex', width: INNER, justifyContent: 'space-between', fontFamily: 'JetBrains Mono', fontSize: 20, color: MUTED },
      h('span', {}, SITE_NAME),
      h('span', {}, footer),
    ),
  );
}

async function picture(node: Node, fonts: Awaited<ReturnType<typeof loadFonts>>): Promise<Buffer> {
  const svg = await satori(node as Parameters<typeof satori>[0], { width: WIDTH, height: HEIGHT, fonts });
  return new Resvg(svg, { fitTo: { mode: 'width', value: WIDTH } }).render().asPng();
}

/* ---- The sitemap ---------------------------------------------------------- */

function sitemap(posts: BlogMeta[]): string {
  const latest = posts.map((post) => post.date).sort().at(-1);
  const entries = [
    { path: '/', lastmod: undefined, priority: '1.0' },
    { path: '/blogs', lastmod: latest, priority: '0.8' },
    ...posts.map((post) => ({ path: `/blogs/${post.slug}`, lastmod: post.date, priority: '0.7' })),
  ];
  const urls = entries.map(
    (entry) =>
      `  <url>\n    <loc>${SITE_URL}${entry.path}</loc>\n` +
      (entry.lastmod ? `    <lastmod>${entry.lastmod}</lastmod>\n` : '') +
      `    <priority>${entry.priority}</priority>\n  </url>`,
  );
  return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.join('\n')}\n</urlset>\n`;
}

/* ---- The plugin ------------------------------------------------------------ */

export function blogPages(): Plugin {
  let config: ResolvedConfig;
  return {
    name: 'blog-pages',
    apply: 'build',
    configResolved(resolved) {
      config = resolved;
    },
    async writeBundle() {
      const out = path.resolve(config.root, config.build.outDir);
      const template = await readFile(path.join(out, 'index.html'), 'utf8');
      const posts = published();
      const write = async (file: string, data: string | Buffer) => {
        await mkdir(path.dirname(path.join(out, file)), { recursive: true });
        await writeFile(path.join(out, file), data);
      };

      const home: Page = {
        path: '/',
        title: SITE_NAME,
        description: 'Charan Sai Yalla — developer portfolio: full-stack development and AI / ML engineering.',
        type: 'website',
        image: '/og/home.png',
        imageAlt: 'Charan Sai Yalla, developer portfolio',
      };
      const listing: Page = {
        path: '/blogs',
        title: `Technical Blogs | ${SITE_NAME}`,
        description: 'Notes, explanations, and learnings from my journey in technology.',
        type: 'website',
        image: '/og/blogs.png',
        imageAlt: 'Technical Blogs by Charan Sai Yalla',
      };
      const pages = posts.map(
        (post): Page => ({
          path: `/blogs/${post.slug}`,
          title: `${fullTitle(post)} | ${SITE_NAME}`,
          description: post.description,
          type: 'article',
          image: `/og/${post.slug}.png`,
          imageAlt: fullTitle(post),
          date: post.date,
        }),
      );

      // The pages: always, even if the pictures below cannot be drawn.
      await write('index.html', withHead(template, home));
      await write('blogs/index.html', withHead(template, listing));
      for (const page of pages) await write(`${page.path.slice(1)}/index.html`, withHead(template, page));
      // Any other address (a post that does not exist, a mistyped one): the
      // app, which shows "Blog not found" for /blogs/<unknown>.
      await write('404.html', withHead(template, home));
      await write('sitemap.xml', sitemap(posts));
      await write('robots.txt', `User-agent: *\nAllow: /\n\nSitemap: ${SITE_URL}/sitemap.xml\n`);

      try {
        const fonts = await loadFonts();
        await write(
          'og/home.png',
          await picture(
            card({
              label: 'DEVELOPER PORTFOLIO',
              title: 'Charan Sai Yalla',
              description: 'Full-stack development and AI / ML engineering: projects, experience and technical blogs.',
              footer: SITE_URL.replace('https://', ''),
            }),
            fonts,
          ),
        );
        await write(
          'og/blogs.png',
          await picture(
            card({
              label: `${posts.length} ${posts.length === 1 ? 'POST' : 'POSTS'}`,
              title: 'Technical Blogs',
              description: listing.description,
              footer: `${SITE_URL.replace('https://', '')}/blogs`,
            }),
            fonts,
          ),
        );
        for (const post of posts) {
          const label = post.series
            ? `${post.series.title.toUpperCase()} · ${number(post)} OF ${String(post.series.parts).padStart(2, '0')}`
            : post.category.toUpperCase();
          await write(
            `og/${post.slug}.png`,
            await picture(
              card({
                label,
                title: post.title,
                description: post.description,
                footer: `${Math.max(1, Math.round(post.readingMinutes))} min read`,
              }),
              fonts,
            ),
          );
        }
        config.logger.info(`  blog pages: ${pages.length + 2} pages with link previews, sitemap.xml, robots.txt`);
      } catch (error) {
        // The site still works; only the preview pictures are missing.
        config.logger.warn(`  blog pages: preview pictures not drawn (${String(error)})`);
      }
    },
  };
}
