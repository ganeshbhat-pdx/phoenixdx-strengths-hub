import Link from 'next/link';
import type { Person } from '@/lib/stats';
import { jobLine } from '@/lib/cards';
import Avatar from '@/components/Avatar';

export default function PersonLine({ p, right, sub }: { p: Person; right?: React.ReactNode; sub?: React.ReactNode }) {
  return (
    <div className="row" style={{ flexWrap: 'nowrap', gap: 14 }}>
      <Avatar name={p.name} ranking={p.ranking} photo={p.photo} size={46} />
      <div style={{ minWidth: 0, flex: 1 }}>
        <Link href={`/people/${p.id}`} className="clip" style={{ display: 'block', fontWeight: 650, color: 'var(--navy)', textDecoration: 'none' }}>
          {p.name}
        </Link>
        <div className="small muted clip">{sub ?? jobLine(p)}</div>
      </div>
      {right}
    </div>
  );
}
