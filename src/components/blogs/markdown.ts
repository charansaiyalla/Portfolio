import { Marked, type Tokens } from 'marked';

/**
 * Markdown to HTML for the posts (GitHub-flavoured: tables, fenced code,
 * task lists, strikethrough). The posts are this site's own files, so their
 * HTML is trusted. Links to other sites open in a new tab; tables scroll
 * sideways on their own on narrow screens; images load lazily.
 */

const escapeAttribute = (value: string) =>
  value.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

const markdown = new Marked({
  gfm: true,
  renderer: {
    link({ href, title, tokens }: Tokens.Link) {
      const text = this.parser.parseInline(tokens);
      const external = /^https?:\/\//i.test(href) && !href.startsWith(window.location.origin);
      const titleAttribute = title ? ` title="${escapeAttribute(title)}"` : '';
      const target = external ? ' target="_blank" rel="noopener noreferrer"' : '';
      return `<a href="${escapeAttribute(href)}"${titleAttribute}${target}>${text}</a>`;
    },
    image({ href, title, text }: Tokens.Image) {
      const titleAttribute = title ? ` title="${escapeAttribute(title)}"` : '';
      return `<img src="${escapeAttribute(href)}" alt="${escapeAttribute(text)}"${titleAttribute} loading="lazy" decoding="async">`;
    },
  },
});

/** Drops a first "# Heading": the page shows the title from config/blogs.ts. */
function withoutTitle(source: string) {
  return source.replace(/^\uFEFF?\s*#(?!#)[^\n]*\n/, '');
}

export function renderMarkdown(source: string): string {
  const html = markdown.parse(withoutTitle(source), { async: false });
  // Tables in a box of their own that scrolls sideways when too wide.
  return html.replace(/<table>/g, '<div class="post__table"><table>').replace(/<\/table>/g, '</table></div>');
}
