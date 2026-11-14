import { useEffect } from 'react';

const SITE_NAME = 'Ganga Jamuna Wholesale';

interface PageMeta {
  /** Page name; rendered as "<title> · Ganga Jamuna Wholesale". */
  title: string;
  description: string;
  /** Adds robots noindex,nofollow. Use on every authenticated page. */
  noindex?: boolean;
}

function upsertMeta(attr: 'name' | 'property', key: string, content: string): HTMLMetaElement {
  let el = document.head.querySelector<HTMLMetaElement>(`meta[${attr}="${key}"]`);
  if (!el) {
    el = document.createElement('meta');
    el.setAttribute(attr, key);
    document.head.appendChild(el);
  }
  el.setAttribute('content', content);
  return el;
}

/** Sets document title, description, Open Graph tags and robots for the current page. */
export function usePageMeta({ title, description, noindex = false }: PageMeta): void {
  useEffect(() => {
    const prevTitle = document.title;
    const desc = document.head.querySelector<HTMLMetaElement>('meta[name="description"]');
    const prevDesc = desc?.getAttribute('content') ?? null;
    const prevOgTitle = document.head.querySelector('meta[property="og:title"]')?.getAttribute('content') ?? null;
    const prevOgDesc = document.head.querySelector('meta[property="og:description"]')?.getAttribute('content') ?? null;

    const fullTitle = `${title} · ${SITE_NAME}`;
    document.title = fullTitle;
    upsertMeta('name', 'description', description);
    upsertMeta('property', 'og:title', fullTitle);
    upsertMeta('property', 'og:description', description);

    let robots: HTMLMetaElement | null = null;
    if (noindex) robots = upsertMeta('name', 'robots', 'noindex,nofollow');

    return () => {
      document.title = prevTitle;
      if (prevDesc !== null) upsertMeta('name', 'description', prevDesc);
      if (prevOgTitle !== null) upsertMeta('property', 'og:title', prevOgTitle);
      if (prevOgDesc !== null) upsertMeta('property', 'og:description', prevOgDesc);
      robots?.remove();
    };
  }, [title, description, noindex]);
}
