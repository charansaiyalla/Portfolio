import { Marked, type Tokens } from 'marked';
import hljs from 'highlight.js/lib/core';
import bash from 'highlight.js/lib/languages/bash';
import c from 'highlight.js/lib/languages/c';
import cpp from 'highlight.js/lib/languages/cpp';
import css from 'highlight.js/lib/languages/css';
import dockerfile from 'highlight.js/lib/languages/dockerfile';
import go from 'highlight.js/lib/languages/go';
import http from 'highlight.js/lib/languages/http';
import java from 'highlight.js/lib/languages/java';
import javascript from 'highlight.js/lib/languages/javascript';
import json from 'highlight.js/lib/languages/json';
import nginx from 'highlight.js/lib/languages/nginx';
import plaintext from 'highlight.js/lib/languages/plaintext';
import python from 'highlight.js/lib/languages/python';
import sql from 'highlight.js/lib/languages/sql';
import typescript from 'highlight.js/lib/languages/typescript';
import xml from 'highlight.js/lib/languages/xml';
import yaml from 'highlight.js/lib/languages/yaml';

/**
 * Markdown to HTML for the posts (GitHub-flavoured: tables, fenced code,
 * task lists, strikethrough). The posts are this site's own files, so their
 * HTML is trusted. Links to other sites open in a new tab; tables scroll
 * sideways on their own on narrow screens; images load lazily and open
 * larger when clicked; headings get ids, for the table of contents and
 * links to a section; code blocks get their language's colours, its name
 * and a Copy button.
 */

// The languages a backend and AI blog is likely to show. A fence with
// another language is shown as plain text, with its name.
const LANGUAGES = {
  bash,
  c,
  cpp,
  css,
  dockerfile,
  go,
  http,
  java,
  javascript,
  json,
  nginx,
  plaintext,
  python,
  sql,
  typescript,
  xml,
  yaml,
};
for (const [name, language] of Object.entries(LANGUAGES)) hljs.registerLanguage(name, language);
hljs.registerAliases(['sh', 'shell', 'zsh', 'console', 'terminal'], { languageName: 'bash' });
hljs.registerAliases(['js', 'jsx', 'mjs', 'cjs'], { languageName: 'javascript' });
hljs.registerAliases(['ts', 'tsx', 'mts'], { languageName: 'typescript' });
hljs.registerAliases(['py'], { languageName: 'python' });
hljs.registerAliases(['yml'], { languageName: 'yaml' });
hljs.registerAliases(['docker'], { languageName: 'dockerfile' });
hljs.registerAliases(['html', 'svg'], { languageName: 'xml' });
hljs.registerAliases(['text', 'txt'], { languageName: 'plaintext' });

/** The names shown above a code block. */
const LANGUAGE_NAMES: Record<string, string> = {
  bash: 'Bash',
  sh: 'Shell',
  shell: 'Shell',
  zsh: 'Shell',
  console: 'Terminal',
  terminal: 'Terminal',
  c: 'C',
  cpp: 'C++',
  css: 'CSS',
  dockerfile: 'Dockerfile',
  docker: 'Dockerfile',
  go: 'Go',
  http: 'HTTP',
  java: 'Java',
  javascript: 'JavaScript',
  js: 'JavaScript',
  mjs: 'JavaScript',
  cjs: 'JavaScript',
  jsx: 'JSX',
  json: 'JSON',
  nginx: 'Nginx',
  python: 'Python',
  py: 'Python',
  sql: 'SQL',
  typescript: 'TypeScript',
  ts: 'TypeScript',
  mts: 'TypeScript',
  tsx: 'TSX',
  html: 'HTML',
  xml: 'XML',
  svg: 'SVG',
  yaml: 'YAML',
  yml: 'YAML',
  text: 'Text',
  txt: 'Text',
  plaintext: 'Text',
};

const escapeHtml = (value: string) =>
  value.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

/** A heading's text as an id: "What Is a Backend?" → "what-is-a-backend". */
const slugify = (html: string) =>
  html
    .toLowerCase()
    .replace(/<[^>]+>/g, '')
    .replace(/&[a-z]+;|&#\d+;/g, '')
    .replace(/[^\p{L}\p{N}\s-]/gu, '')
    .trim()
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-') || 'section';

// The ids given out in the post being rendered, so two headings with the
// same words still get their own ("summary", "summary-2").
let usedIds = new Map<string, number>();

const markdown = new Marked({
  gfm: true,
  renderer: {
    heading({ tokens, depth }: Tokens.Heading) {
      const html = this.parser.parseInline(tokens);
      const base = slugify(html);
      const count = (usedIds.get(base) ?? 0) + 1;
      usedIds.set(base, count);
      const id = count === 1 ? base : `${base}-${count}`;
      // A "#" after it links to the section (BlogPostPage copies the link).
      return `<h${depth} id="${id}">${html}<a class="post__anchor" href="#${id}" aria-label="Copy a link to this section">#</a></h${depth}>\n`;
    },
    link({ href, title, tokens }: Tokens.Link) {
      const text = this.parser.parseInline(tokens);
      const external = /^https?:\/\//i.test(href) && !href.startsWith(window.location.origin);
      const titleAttribute = title ? ` title="${escapeHtml(title)}"` : '';
      const target = external ? ' target="_blank" rel="noopener noreferrer"' : '';
      return `<a href="${escapeHtml(href)}"${titleAttribute}${target}>${text}</a>`;
    },
    image({ href, title, text }: Tokens.Image) {
      const titleAttribute = title ? ` title="${escapeHtml(title)}"` : '';
      // A button around it: clicking opens it larger (ImageViewer).
      const label = text ? `Enlarge image: ${escapeHtml(text)}` : 'Enlarge image';
      return `<button type="button" class="post__image" aria-label="${label}"><img src="${escapeHtml(href)}" alt="${escapeHtml(text)}"${titleAttribute} loading="lazy" decoding="async"></button>`;
    },
    code({ text, lang }: Tokens.Code) {
      const language = (lang ?? '').trim().split(/\s+/)[0].toLowerCase();
      const known = language !== '' && hljs.getLanguage(language) !== undefined;
      const code = known ? hljs.highlight(text, { language, ignoreIllegals: true }).value : escapeHtml(text);
      const name = LANGUAGE_NAMES[language] ?? (language ? language.toUpperCase() : 'Code');
      return (
        `<div class="post__code">` +
        `<div class="post__code-bar"><span class="post__code-language">${escapeHtml(name)}</span>` +
        `<button type="button" class="post__code-copy" aria-label="Copy the code">Copy</button></div>` +
        `<pre><code${known ? ` class="hljs language-${language}"` : ''}>${code}</code></pre>` +
        `</div>\n`
      );
    },
  },
});

/** Drops a first "# Heading": the page shows the title from config/blogs.ts. */
function withoutTitle(source: string) {
  return source.replace(/^\uFEFF?\s*#(?!#)[^\n]*\n/, '');
}

export function renderMarkdown(source: string): string {
  usedIds = new Map();
  const html = markdown.parse(withoutTitle(source), { async: false });
  // Tables in a box of their own that scrolls sideways when too wide.
  return html.replace(/<table>/g, '<div class="post__table"><table>').replace(/<\/table>/g, '</table></div>');
}
