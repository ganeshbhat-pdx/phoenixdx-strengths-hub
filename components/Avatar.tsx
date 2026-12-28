import { themeColour } from '@/lib/strengths';

export function initials(name: string) {
  const parts = name.trim().split(/\s+/);
  return ((parts[0]?.[0] ?? '') + (parts.length > 1 ? parts[parts.length - 1][0] : '')).toUpperCase();
}

/** The person's photo ringed in their top two theme colours, or their initials on the same two colours. */
export default function Avatar({ name, ranking, photo, size = 56 }: { name: string; ranking: string[]; photo?: string | null; size?: number }) {
  const a = themeColour(ranking[0] ?? '');
  const b = themeColour(ranking[1] ?? ranking[0] ?? '');
  return (
    <span
      aria-hidden
      className="cell"
      style={{
        width: size,
        height: size,
        borderRadius: '50%',
        flex: 'none',
        display: 'grid',
        placeItems: 'center',
        position: 'relative',
        color: '#fff',
        fontFamily: 'var(--display)',
        fontWeight: 700,
        animationDelay: `${-(name.length * 1.7) % 9}s`,
        fontSize: size * 0.36,
        letterSpacing: '0.02em',
        background: `radial-gradient(circle at 30% 25%, rgba(255,255,255,.55), transparent 40%), linear-gradient(135deg, ${a}, ${b})`,
        boxShadow: `0 8px 22px -8px ${a}, inset 0 1px 0 rgba(255,255,255,.5)`,
        textShadow: '0 1px 2px rgba(0,0,0,.25)',
      }}
    >
      {photo ? <img src={photo} alt="" className="face" style={{ '--in': `${Math.max(3, size * 0.05)}px` } as React.CSSProperties} /> : initials(name)}
    </span>
  );
}
