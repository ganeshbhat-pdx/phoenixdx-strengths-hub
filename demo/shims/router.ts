// A tiny hash router. The site's own paths are kept in the code; the address bar shows plain #names.
import { useSyncExternalStore } from 'react';
import { THEMES } from '../../lib/strengths';

const slug = (s: string) => s.toLowerCase();

export function toHash(href: string): string {
  const u = new URL(href, 'http://demo');
  const q = u.searchParams;
  const person = u.pathname.match(/^\/people\/(\d+)(\/edit)?$/);
  if (person) return `#person-${person[1]}${person[2] ? '-edit' : ''}`;
  if (u.pathname === '/') return '#home';
  if (u.pathname === '/login') return '#sign-in';
  if (u.pathname === '/directory/new') return q.get('for') ? '#add-colleague' : '#add';
  if (u.pathname === '/admin') return '#admin';
  if (u.pathname === '/match') return q.get('for') ? `#match-${q.get('for')}` : '#match';
  if (u.pathname === '/hub') {
    const v = q.get('view');
    if (!v) return '#hub';
    const extra = v === 'theme' ? q.get('theme') : v === 'domain' ? q.get('domain') : null;
    return `#hub-${v}${extra ? '-' + slug(extra) : ''}`;
  }
  return '#' + u.pathname.slice(1);
}

export function toPath(hash: string): string {
  const h = hash.replace(/^#/, '');
  let m;
  if (!h || h === 'home') return '/';
  if (h === 'sign-in') return '/login';
  if (h === 'add') return '/directory/new';
  if (h === 'add-colleague') return '/directory/new?for=other';
  if (h === 'admin' || h === 'hr-tools') return '/admin';
  if ((m = h.match(/^person-(\d+)(-edit)?$/))) return `/people/${m[1]}${m[2] ? '/edit' : ''}`;
  if ((m = h.match(/^match-(\d+)$/))) return `/match?for=${m[1]}`;
  if ((m = h.match(/^hub-theme-(.+)$/))) return `/hub?view=theme&theme=${THEMES.find((t) => slug(t.name) === m![1])?.name ?? 'Achiever'}`;
  if ((m = h.match(/^hub-domain-(.+)$/))) return `/hub?view=domain&domain=${m[1]}`;
  if ((m = h.match(/^hub-(\w+)$/))) return `/hub?view=${m[1]}`;
  return ['directory', 'hub', 'match', 'constellation'].includes(h) ? '/' + h : '/';
}

// `route` is a new object on every navigation, so views can tell a repeated link from no change.
let route = { path: toPath(location.hash) };
const subs = new Set<() => void>();
function go(path: string) {
  route = { path };
  window.scrollTo(0, 0);
  subs.forEach((f) => f());
}
window.addEventListener('hashchange', () => go(toPath(location.hash)));

export function navigate(href: string) {
  const h = toHash(href);
  if (location.hash === h) go(toPath(h));
  else location.hash = h;
}
export function replaceUrl(url: string) {
  try {
    history.replaceState(null, '', toHash(url));
  } catch {
    /* some frames refuse; the view itself still works */
  }
}
export const useRoute = () => useSyncExternalStore((f) => (subs.add(f), () => subs.delete(f)), () => route);
