import { findTheme } from '@/lib/strengths';
import type { CSSProperties } from 'react';

export default function ThemeChip({ name, rank, size = 'md' }: { name: string; rank?: number; size?: 'md' | 'lg' }) {
  const t = findTheme(name);
  return (
    <span className={`chip ${size === 'lg' ? 'lg' : ''}`} style={{ '--c': t?.colour ?? '#64748b' } as CSSProperties} title={t?.blurb}>
      <span className="dot">{rank ?? ''}</span>
      {name}
    </span>
  );
}
