'use client';
import { useMemo, useState } from 'react';
import Link from 'next/link';
import { motion, AnimatePresence } from 'motion/react';
import { Search, Plus, FileText, Mail, CalendarDays, Pencil } from 'lucide-react';
import type { Person } from '@/lib/stats';
import { formatDate } from '@/lib/format';
import { THEMES } from '@/lib/strengths';
import GlassCard from '@/components/GlassCard';
import ThemeChip from '@/components/ThemeChip';
import Avatar from '@/components/Avatar';
import EmptyState from '@/components/EmptyState';

type Sort = 'name' | 'team' | 'date';

export default function DirectoryView({ people, myId, isAdmin }: { people: Person[]; myId: number | null; isAdmin: boolean }) {
  const [q, setQ] = useState('');
  const [team, setTeam] = useState('');
  const [themeFilter, setThemeFilter] = useState('');
  const [sort, setSort] = useState<Sort>('name');
  const teams = useMemo(() => [...new Set(people.map((p) => p.team).filter(Boolean))].sort(), [people]);

  const shown = useMemo(() => {
    const needle = q.trim().toLowerCase();
    return people
      .filter((p) => !team || p.team === team)
      .filter((p) => !themeFilter || p.ranking.slice(0, 5).includes(themeFilter))
      .filter(
        (p) =>
          !needle ||
          [p.name, p.role, p.team, p.email, p.chapter ?? '', ...p.ranking.slice(0, 5)].some((v) => v.toLowerCase().includes(needle)),
      )
      .sort((a, b) =>
        sort === 'team'
          ? a.team.localeCompare(b.team) || a.name.localeCompare(b.name)
          : sort === 'date'
            ? (b.testDate ?? '').localeCompare(a.testDate ?? '')
            : a.name.localeCompare(b.name),
      );
  }, [people, q, team, themeFilter, sort]);

  return (
    <div className="stack" style={{ gap: 'var(--gap)' }}>
      <div className="spread">
        <div className="stack" style={{ gap: 8 }}>
          <span className="eyebrow">Directory</span>
          <h1>Our people</h1>
          <p className="lede">
            {people.length} {people.length === 1 ? 'colleague' : 'colleagues'} and their top five themes.
          </p>
        </div>
        <div className="row">
          {myId ? (
            <Link href={`/people/${myId}/edit`} className="btn btn-glass btn-lg">
              <Pencil size={20} aria-hidden /> Update my card
            </Link>
          ) : (
            <Link href="/directory/new" className={`btn btn-lg ${isAdmin ? 'btn-glass' : 'btn-primary'}`}>
              <Plus size={22} aria-hidden /> Add my results
            </Link>
          )}
          {isAdmin && (
            <Link href="/directory/new?for=other" className="btn btn-primary btn-lg">
              <Plus size={22} aria-hidden /> Add a colleague
            </Link>
          )}
        </div>
      </div>

      {people.length === 0 ? (
        <EmptyState title="No one has added results yet" />
      ) : (
        <>
          <GlassCard className="pad-sm">
            <div style={{ display: 'grid', gridTemplateColumns: 'minmax(240px, 2fr) repeat(3, minmax(170px, 1fr))', gap: 14 }} className="dir-filters">
              <label className="field">
                <span>Search</span>
                <div style={{ position: 'relative' }}>
                  <Search size={20} aria-hidden style={{ position: 'absolute', left: 16, top: '50%', transform: 'translateY(-50%)', color: 'var(--slate-soft)' }} />
                  <input
                    className="input"
                    style={{ paddingLeft: 48 }}
                    value={q}
                    onChange={(e) => setQ(e.target.value)}
                    placeholder="Name, role, team or theme"
                  />
                </div>
              </label>
              <label className="field">
                <span>Team</span>
                <select className="select" value={team} onChange={(e) => setTeam(e.target.value)}>
                  <option value="">All teams</option>
                  {teams.map((t) => (
                    <option key={t}>{t}</option>
                  ))}
                </select>
              </label>
              <label className="field">
                <span>Has in top five</span>
                <select className="select" value={themeFilter} onChange={(e) => setThemeFilter(e.target.value)}>
                  <option value="">Any theme</option>
                  {THEMES.map((t) => (
                    <option key={t.name}>{t.name}</option>
                  ))}
                </select>
              </label>
              <label className="field">
                <span>Sort by</span>
                <select className="select" value={sort} onChange={(e) => setSort(e.target.value as Sort)}>
                  <option value="name">Name</option>
                  <option value="team">Team</option>
                  <option value="date">Newest test date</option>
                </select>
              </label>
            </div>
          </GlassCard>

          <p className="muted" aria-live="polite">
            Showing {shown.length} of {people.length}
          </p>

          <motion.div layout className="cards">
            <AnimatePresence mode="popLayout">
              {shown.map((p, i) => (
                <motion.div
                  key={p.id}
                  layout
                  initial={{ opacity: 0, y: 16, scale: 0.98 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={{ opacity: 0, scale: 0.96 }}
                  transition={{ duration: 0.45, delay: Math.min(i, 12) * 0.03, ease: [0.22, 1, 0.36, 1] }}
                >
                  <PersonCard p={p} mine={p.id === myId} />
                </motion.div>
              ))}
            </AnimatePresence>
          </motion.div>
        </>
      )}
      <style>{`@media (max-width: 980px){ .dir-filters{ grid-template-columns: 1fr 1fr !important; } } @media (max-width: 560px){ .dir-filters{ grid-template-columns: 1fr !important; } }`}</style>
    </div>
  );
}

function PersonCard({ p, mine }: { p: Person; mine: boolean }) {
  return (
    <GlassCard interactive className="pad-sm col">
      <div className="row" style={{ flexWrap: 'nowrap' }}>
        <Avatar name={p.name} ranking={p.ranking} photo={p.photo} size={72} />
        <div style={{ minWidth: 0, flex: 1 }}>
          <h3 style={{ display: 'flex', gap: 8, alignItems: 'center', flexWrap: 'wrap' }}>
            <Link href={`/people/${p.id}`} style={{ color: 'inherit', textDecoration: 'none' }}>
              {p.name}
            </Link>
            {mine && (
              <span className="small" style={{ background: 'var(--navy)', color: '#fff', borderRadius: 999, padding: '2px 10px', fontWeight: 700 }}>
                You
              </span>
            )}
          </h3>
          <p className="clip" style={{ fontWeight: 600, color: 'var(--navy)' }}>{p.role || 'Role not added yet'}</p>
          <p className="muted clip">{p.team || 'Team not added yet'}</p>
        </div>
      </div>
      <div className="chips">
        {p.ranking.slice(0, 5).map((t, i) => (
          <ThemeChip key={t} name={t} rank={i + 1} />
        ))}
      </div>
      <div style={{ display: 'grid', gap: 8 }} className="small foot">
        {p.email && (
          <a href={`mailto:${p.email}`} style={{ display: 'inline-flex', gap: 8, alignItems: 'center', wordBreak: 'break-all' }}>
            <Mail size={18} aria-hidden /> {p.email}
          </a>
        )}
        <span style={{ display: 'inline-flex', gap: 8, alignItems: 'center' }}>
          <CalendarDays size={18} aria-hidden /> Tested {formatDate(p.testDate)}
        </span>
      </div>
      <div className="row" style={{ gap: 10 }}>
        <Link href={`/people/${p.id}`} className="btn btn-navy" style={{ flex: 1 }}>
          View profile
        </Link>
        {p.hasReport && (
          <a href={`/api/employees/${p.id}/report`} target="_blank" rel="noopener" className="btn btn-glass">
            <FileText size={18} aria-hidden /> Report
          </a>
        )}
      </div>
    </GlassCard>
  );
}
