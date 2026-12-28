// A tiny in-page router. The dashboard is one page inside Claude, so the website's
// links ("/people/3", "/hub?view=teams") change state here instead of loading a URL.
import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from 'react';

const HASH: Record<string, string> = { '/': 'home', '/ask': 'ask', '/board': 'board', '/directory': 'directory', '/hub': 'hub', '/match': 'match', '/constellation': 'constellation', '/data': 'data' };

export function pathFromHash(hash: string): string | null {
  const h = hash.replace(/^#/, '');
  const person = h.match(/^person-(\d+)$/);
  if (person) return `/people/${person[1]}`;
  return Object.keys(HASH).find((k) => HASH[k] === h) ?? null;
}

export function hashFor(href: string): string {
  const path = href.split('?')[0];
  const person = path.match(/^\/people\/(\d+)/);
  return person ? `person-${person[1]}` : (HASH[path] ?? 'home');
}

const Ctx = createContext<{ href: string; go: (h: string) => void }>({ href: '/', go: () => {} });
export const useRoute = () => useContext(Ctx);

export function RouterProvider({ children }: { children: ReactNode }) {
  const [href, setHref] = useState(() => pathFromHash(location.hash) ?? '/');
  useEffect(() => {
    const on = () => {
      const p = pathFromHash(location.hash);
      if (p) setHref((cur) => (hashFor(cur) === hashFor(p) ? cur : p));
    };
    addEventListener('hashchange', on);
    return () => removeEventListener('hashchange', on);
  }, []);
  const go = useCallback((h: string) => {
    setHref(h);
    try {
      location.hash = hashFor(h);
    } catch {
      /* the frame may refuse it; the view still changes */
    }
    scrollTo(0, 0);
  }, []);
  return <Ctx.Provider value={{ href, go }}>{children}</Ctx.Provider>;
}
