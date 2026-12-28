import type { AnchorHTMLAttributes } from 'react';
import { hashFor, useRoute } from './router';

// Stands in for next/link so the website's components run unchanged in the dashboard.
export default function Link({ href, onClick, ...rest }: AnchorHTMLAttributes<HTMLAnchorElement> & { href: string }) {
  const { go } = useRoute();
  return (
    <a
      {...rest}
      href={`#${hashFor(href)}`}
      onClick={(e) => {
        e.preventDefault();
        onClick?.(e);
        go(href);
      }}
    />
  );
}
