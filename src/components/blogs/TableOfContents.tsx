import { useEffect, useMemo, useRef, useState, type MouseEvent } from 'react';
import { goToSection } from './sections';

interface Heading {
  id: string;
  text: string;
  /** 0 for the post's main sections, 1 for the ones inside them. */
  level: number;
}

/** The post's sections, from its headings in the rendered text (their ids
 *  come from markdown.ts). */
function readHeadings(html: string): Heading[] {
  const found = [...new DOMParser().parseFromString(html, 'text/html').querySelectorAll<HTMLElement>('h2[id], h3[id]')];
  const top = Math.min(...found.map((heading) => Number(heading.tagName[1])));
  return found.map((heading) => {
    const copy = heading.cloneNode(true) as HTMLElement;
    copy.querySelector('.post__anchor')?.remove();
    return {
      id: heading.id,
      text: (copy.textContent ?? '').trim(),
      level: Math.min(1, Number(heading.tagName[1]) - top),
    };
  });
}

interface Props {
  /** The post's text, as rendered. */
  html: string | null;
  /** Opens the list on a phone (the "c" shortcut). */
  openSignal: number;
}

/**
 * The post's sections: beside the text on wide screens, the one being read
 * marked as the page scrolls; above the text, folded, everywhere else.
 * Left out when a post has fewer than two sections.
 */
export function TableOfContents({ html, openSignal }: Props) {
  const headings = useMemo(() => (html === null ? [] : readHeadings(html)), [html]);
  const [active, setActive] = useState<string | null>(null);
  const detailsRef = useRef<HTMLDetailsElement>(null);
  const sideRef = useRef<HTMLElement>(null);

  // The section being read: the last one whose heading has passed a line a
  // third of the way down the screen; at the very end, the last section.
  useEffect(() => {
    if (headings.length < 2) return;
    const elements = headings
      .map((heading) => document.getElementById(heading.id))
      .filter((element): element is HTMLElement => element !== null);
    let frame = 0;
    const update = () => {
      frame = 0;
      const line = window.innerHeight * 0.33;
      let current: string | null = null;
      for (const element of elements) {
        if (element.getBoundingClientRect().top <= line) current = element.id;
        else break;
      }
      const left = document.documentElement.scrollHeight - window.scrollY - window.innerHeight;
      if (left < 4 && elements.length > 0 && current !== null) current = elements[elements.length - 1].id;
      setActive(current);
    };
    const schedule = () => {
      if (!frame) frame = requestAnimationFrame(update);
    };
    update();
    window.addEventListener('scroll', schedule, { passive: true });
    window.addEventListener('resize', schedule);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener('scroll', schedule);
      window.removeEventListener('resize', schedule);
    };
  }, [headings]);

  // Keeps the marked section in view in a long side list.
  useEffect(() => {
    const link = active ? sideRef.current?.querySelector<HTMLElement>(`[data-id="${CSS.escape(active)}"]`) : null;
    const list = sideRef.current?.querySelector<HTMLElement>('.toc__list');
    if (!link || !list || list.scrollHeight <= list.clientHeight) return;
    const { offsetTop, offsetHeight } = link;
    if (offsetTop < list.scrollTop || offsetTop + offsetHeight > list.scrollTop + list.clientHeight) {
      list.scrollTo({ top: offsetTop - list.clientHeight / 2, behavior: 'smooth' });
    }
  }, [active]);

  // "c": on a phone, opens the folded list and puts the focus in it; on a
  // wide screen, puts the focus on the section being read.
  useEffect(() => {
    if (openSignal === 0) return;
    const details = detailsRef.current;
    const inline = details && getComputedStyle(details).display !== 'none';
    if (inline) {
      details.open = true;
      details.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
      details.querySelector<HTMLElement>('summary')?.focus();
    } else {
      const target =
        sideRef.current?.querySelector<HTMLElement>('[aria-current="location"]') ??
        sideRef.current?.querySelector<HTMLElement>('a');
      target?.focus();
    }
  }, [openSignal]);

  if (headings.length < 2) return null;

  const onClick = (event: MouseEvent<HTMLAnchorElement>, id: string) => {
    if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    // The open list (on a phone) pushes the text down: closed first, and the
    // way to the section measured once the text is back in place.
    const details = detailsRef.current;
    if (details?.open) {
      details.open = false;
      requestAnimationFrame(() => goToSection(id));
    } else {
      goToSection(id);
    }
  };

  const list = (
    <ol className="toc__list">
      {headings.map((heading) => (
        <li key={heading.id} className="toc__item" data-level={heading.level}>
          <a
            href={`#${heading.id}`}
            className="toc__link"
            data-id={heading.id}
            aria-current={active === heading.id ? 'location' : undefined}
            onClick={(event) => onClick(event, heading.id)}
          >
            {heading.text}
          </a>
        </li>
      ))}
    </ol>
  );

  const activeText = headings.find((heading) => heading.id === active)?.text;

  return (
    <>
      <nav ref={sideRef} className="toc toc--side" aria-label="Contents">
        <div className="toc__sticky">
          <p className="toc__title">Contents</p>
          {list}
        </div>
      </nav>
      <details ref={detailsRef} className="toc toc--inline">
        <summary className="toc__summary">
          <span className="toc__title">Contents</span>
          <span className="toc__now">{activeText ?? `${headings.length} sections`}</span>
        </summary>
        <nav aria-label="Contents">{list}</nav>
      </details>
    </>
  );
}
