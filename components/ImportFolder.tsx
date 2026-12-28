'use client';
import { useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { AnimatePresence, motion } from 'motion/react';
import { CheckCircle2, ChevronDown, FileText, FolderOpen, FolderUp, Pencil, X } from 'lucide-react';
import type { Person } from '@/lib/stats';
import { DETAIL_LABEL, listOf, missing, missingText, sameName, suggestEmail, type Detail } from '@/lib/cards';
import { checkFile, droppedFiles, newestOnly, pickedFiles, readStaffList, type FolderFile, type FoundReport, type LeftOut, type StaffRow } from '@/lib/folder';
import { orgChanges } from '@/lib/org';
import { formatDate } from '@/lib/format';
import GlassCard from './GlassCard';
import Avatar from './Avatar';
import ThemeChip from './ThemeChip';
import Liquid from './Liquid';
import s from './import.module.css';

type Field = 'name' | Detail;
type Values = Record<Field, string>;
interface Row {
  key: number;
  report: FoundReport;
  /** Earlier reports for the same person, kept in their log. */
  older: LeftOut[];
  v: Values;
  /** What the report and staff list didn't have: these are asked for. */
  ask: Field[];
  /** The card this report belongs to, when the person is already in the hub. */
  match: Person | null;
  chapter: string;
  manager: string;
  open: boolean;
  state: 'ready' | 'saving' | 'saved';
  error: string;
  id?: number;
}
type Step = { at: 'start' } | { at: 'checking'; done: number; total: number; marks: ('report' | 'other')[] } | { at: 'review' } | { at: 'saved' };

const LABEL: Record<Field, string> = { name: 'Full name', email: 'Company email', role: 'Role', team: 'Team', testDate: 'Date of the assessment' };
const EASE = [0.22, 1, 0.36, 1] as const;
const pause = (ms: number) => new Promise((r) => setTimeout(r, ms));
const people_ = (n: number, one: string, many = one + 's') => `${n} ${n === 1 ? one : many}`;

export default function ImportFolder({ people, sample, after }: { people: Person[]; sample?: () => FolderFile[]; after?: React.ReactNode }) {
  const router = useRouter();
  const [step, setStep] = useState<Step>({ at: 'start' });
  const [rows, setRows] = useState<Row[]>([]);
  const [left, setLeft] = useState<LeftOut[]>([]);
  const [lists, setLists] = useState<string[]>([]);
  const [showLeft, setShowLeft] = useState(false);
  const [drag, setDrag] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const folder = useRef<HTMLInputElement>(null);
  const files = useRef<HTMLInputElement>(null);
  const teams = useMemo(() => [...new Set(people.map((p) => p.team).filter(Boolean))].sort(), [people]);
  const roles = useMemo(() => [...new Set(people.map((p) => p.role).filter(Boolean))].sort(), [people]);

  const edit = (key: number, change: Partial<Row>) => setRows((all) => all.map((r) => (r.key === key ? { ...r, ...change } : r)));

  function makeRow(report: FoundReport, key: number, older: LeftOut[], staff: StaffRow[]): Row {
    const name = report.parsed.name ?? '';
    const listed = staff.find((x) => sameName(x.name, name));
    const match = people.find((p) => (listed?.email && p.email === listed.email) || sameName(p.name, name)) ?? null;
    // An org chart file can name a manager; turn that into the address cards use.
    const org = listed ? orgChanges([listed, ...staff], [...people, { id: -1, name, email: listed.email, role: '', team: '', testDate: null, ranking: [] }]).changes.find((c) => c.id === (match?.id ?? -1)) : undefined;
    const v: Values = {
      name: match?.name ?? name,
      email: match?.email || listed?.email || '',
      role: listed?.role || match?.role || '',
      team: listed?.team || match?.team || '',
      testDate: report.parsed.testDate ?? '',
    };
    return { key, report, older, v, ask: (Object.keys(LABEL) as Field[]).filter((f) => !v[f]), match, chapter: org?.chapter ?? listed?.chapter ?? '', manager: org?.manager ?? '', open: false, state: 'ready', error: '' };
  }

  async function check(list: FolderFile[]) {
    setError('');
    if (!list.length) {
      setError('That folder is empty.');
      return;
    }
    const found: FoundReport[] = [];
    const out: LeftOut[] = [];
    const staff: StaffRow[] = [];
    const used: string[] = [];
    const marks: ('report' | 'other')[] = [];
    setStep({ at: 'checking', done: 0, total: list.length, marks: [] });
    for (const f of list) {
      const people = /\.csv$/i.test(f.file.name) && f.file.size < 2_000_000 ? readStaffList(await f.file.text()) : [];
      if (people.length) {
        staff.push(...people);
        used.push(f.file.name);
        marks.push('report');
      } else {
        // A short beat per file in small folders, so each one can be seen being sorted.
        const [r] = await Promise.all([checkFile(f), pause(list.length <= 40 ? 160 : 0)]);
        if ('reason' in r) out.push(r);
        else found.push(r);
        marks.push('reason' in r ? 'other' : 'report');
      }
      setStep({ at: 'checking', done: marks.length, total: list.length, marks: [...marks] });
    }
    await pause(350);
    const { keep, older } = newestOnly(found);
    setRows(keep.map((k, i) => makeRow(k, i, older.filter((o) => o.parsed?.name && k.parsed.name && sameName(o.parsed.name, k.parsed.name)), staff)));
    setLeft(out);
    setLists(used);
    setShowLeft(false);
    setStep({ at: 'review' });
  }

  async function send(row: Row, report: FolderFile, testDate: string, ranking: string[], id?: number) {
    const body = new FormData();
    for (const f of ['name', 'email', 'role', 'team'] as const) body.set(f, row.v[f]);
    body.set('testDate', testDate);
    body.set('ranking', JSON.stringify(ranking));
    body.set('report', report.file);
    body.set('onBehalf', '1');
    if (row.chapter) body.set('chapter', row.chapter);
    if (row.manager) body.set('manager', row.manager);
    const res = await fetch(id ? `/api/employees/${id}` : '/api/employees', { method: id ? 'PATCH' : 'POST', body });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error(data.error ?? 'That one couldn’t be saved. Please try again.');
    return data.id as number;
  }

  const ready = rows.filter((r) => r.v.name.trim().length > 1 && r.state !== 'saved');
  const nameless = rows.filter((r) => r.v.name.trim().length < 2).length;
  const gaps = ready.filter((r) => missing(r.v).length).length;

  async function saveAll() {
    setSaving(true);
    let failed = 0;
    for (const row of ready) {
      edit(row.key, { state: 'saving', error: '' });
      try {
        const id = await send(row, row.report, row.v.testDate, row.report.parsed.ranking, row.id ?? row.match?.id);
        edit(row.key, { id });
        for (const o of row.older) await send(row, o, o.parsed!.testDate ?? '', o.parsed!.ranking, id);
        edit(row.key, { state: 'saved', id });
      } catch (e) {
        failed++;
        edit(row.key, { state: 'ready', error: (e as Error).message, open: true });
      }
    }
    setSaving(false);
    router.refresh();
    if (!failed && !nameless) {
      setStep({ at: 'saved' });
      window.scrollTo({ top: 0 });
    }
  }

  if (step.at === 'saved') {
    return (
      <GlassCard className="pad stack">
        <div className="row" style={{ flexWrap: 'nowrap' }}>
          <CheckCircle2 size={44} color="#0E9F6E" aria-hidden style={{ flex: 'none' }} />
          <div>
            <h2>{people_(rows.length, 'card')} saved</h2>
            <p>{rows.some((r) => missing(r.v).length) ? 'Some still have gaps. Each person can sign in with their work email, find their card and fill in the rest.' : 'Every card is complete.'}</p>
          </div>
        </div>
        <ul className={s.done}>
          {rows.map((r) => (
            <li key={r.key}>
              <Avatar name={r.v.name} ranking={r.report.parsed.ranking} photo={r.match?.photo} size={46} />
              <div style={{ minWidth: 0, flex: 1 }}>
                <Link href={`/people/${r.id}`} style={{ fontWeight: 700, color: 'var(--navy)' }}>
                  {r.v.name}
                </Link>
                <div className="small muted">{missing(r.v).length ? `Still needs ${missingText(r.v)}` : 'Complete'}</div>
              </div>
            </li>
          ))}
        </ul>
        <div className="row">
          <button
            type="button"
            className="btn btn-navy"
            onClick={() => {
              setRows([]);
              setStep({ at: 'start' });
            }}
          >
            <FolderUp size={20} aria-hidden /> Add another folder
          </button>
          {after}
        </div>
      </GlassCard>
    );
  }

  if (step.at === 'review') {
    return (
      <div className="stack" style={{ gap: 'var(--gap)' }}>
        <GlassCard className="pad stack">
          <div className="spread">
            <h2>{rows.length ? `${people_(rows.length, 'person', 'people')} found` : 'No CliftonStrengths reports in there'}</h2>
            <button type="button" className="btn btn-glass" disabled={saving} onClick={() => setStep({ at: 'start' })}>
              Choose a different folder
            </button>
          </div>
          <p>
            {rows.length
              ? `We read the themes${lists.length ? `, and used ${listOf(lists.map((l) => `“${l}”`))} for roles, teams and emails` : ''}. Add anything we couldn’t find below, or leave it for the person to fill in.`
              : 'Look for the PDFs people download from Gallup, called “CliftonStrengths 34” or “Top 5”.'}
          </p>
          {left.length > 0 && (
            <div>
              <button type="button" className={s.toggle} aria-expanded={showLeft} onClick={() => setShowLeft(!showLeft)}>
                <ChevronDown size={20} aria-hidden style={{ transform: showLeft ? 'rotate(180deg)' : undefined, transition: 'transform .25s' }} />
                {people_(left.length, 'other file')} left out
              </button>
              {showLeft && (
                <ul className={s.left}>
                  {left.map((l, i) => (
                    <li key={i}>
                      <span className="clip" title={l.path}>
                        {l.file.name}
                      </span>
                      <span className="muted small">{l.reason}</span>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          )}
        </GlassCard>

        <AnimatePresence initial>
          {rows.map((r, i) => (
            <motion.div key={r.key} layout="position" initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, scale: 0.97 }} transition={{ duration: 0.45, delay: Math.min(i, 8) * 0.06, ease: EASE }}>
              <RowCard row={r} people={people} saving={saving} onEdit={(c) => edit(r.key, c)} onRemove={() => setRows((all) => all.filter((x) => x.key !== r.key))} />
            </motion.div>
          ))}
        </AnimatePresence>
        <datalist id="import-teams">{teams.map((t) => <option key={t} value={t} />)}</datalist>
        <datalist id="import-roles">{roles.map((t) => <option key={t} value={t} />)}</datalist>

        {rows.length > 0 && (
          <GlassCard className="pad-sm">
            <div className="spread">
              <p style={{ flex: '1 1 300px' }}>
                {nameless > 0 && <strong style={{ color: 'var(--navy)' }}>{people_(nameless, 'report needs', 'reports need')} a name before saving. </strong>}
                {gaps > 0 ? `${people_(gaps, 'card')} will be saved with gaps for the person to fill in.` : ready.length > 0 ? 'Everything is filled in.' : ''}
              </p>
              <button type="button" className="btn btn-primary btn-lg" disabled={saving || !ready.length} onClick={saveAll}>
                {saving ? 'Saving…' : `Save ${people_(ready.length, 'card')}`}
              </button>
            </div>
          </GlassCard>
        )}
      </div>
    );
  }

  const checking = step.at === 'checking' ? step : null;
  return (
    <GlassCard className="pad stack">
      <div className="stack" style={{ gap: 6 }}>
        <h2>Add reports from a folder</h2>
        <p>Drop in the whole folder, even if other files are mixed in. We pick out the CliftonStrengths reports, read each one, and ask you only for what’s missing.</p>
      </div>
      <div
        className={s.drop}
        data-over={drag || undefined}
        onDragOver={(e) => {
          e.preventDefault();
          setDrag(true);
        }}
        onDragLeave={(e) => !e.currentTarget.contains(e.relatedTarget as Node) && setDrag(false)}
        onDrop={(e) => {
          e.preventDefault();
          setDrag(false);
          if (!checking) droppedFiles(e.dataTransfer).then(check);
        }}
      >
        <Liquid active={!!checking || drag} />
        <div className={s.inside}>
          {checking ? (
            <>
              <strong className={s.big} role="status">
                Checking file {Math.min(checking.done + 1, checking.total)} of {checking.total}
              </strong>
              <div className={s.marks} aria-hidden>
                {Array.from({ length: Math.min(checking.total, 60) }, (_, i) => (
                  <motion.span key={i} className={s.mark} data-kind={checking.marks[Math.floor((i / Math.min(checking.total, 60)) * checking.total)]} animate={checking.marks[i] ? { scale: [1, 1.35, 1] } : {}} transition={{ duration: 0.4 }} />
                ))}
              </div>
              <span className="muted">
                {people_(checking.marks.filter((m) => m === 'report').length, 'useful file')} so far
              </span>
            </>
          ) : (
            <>
              <FolderOpen size={52} color="#051327" aria-hidden />
              <strong className={s.big}>Drop a folder here</strong>
              <div className="row" style={{ justifyContent: 'center' }}>
                <button type="button" className="btn btn-primary" onClick={() => folder.current?.click()}>
                  <FolderUp size={20} aria-hidden /> Choose a folder
                </button>
                <button type="button" className="btn btn-glass" onClick={() => files.current?.click()}>
                  <FileText size={20} aria-hidden /> Choose files
                </button>
              </div>
              <span className="muted small">Files are checked on your computer. Only the reports you save are uploaded.</span>
            </>
          )}
        </div>
        <input
          ref={(el) => {
            folder.current = el;
            el?.setAttribute('webkitdirectory', '');
          }}
          type="file"
          multiple
          hidden
          onChange={(e) => {
            const list = pickedFiles(e.target.files);
            e.target.value = '';
            if (list.length) check(list);
          }}
        />
        <input
          ref={files}
          type="file"
          multiple
          accept=".pdf,.csv"
          hidden
          onChange={(e) => {
            const list = pickedFiles(e.target.files);
            e.target.value = '';
            if (list.length) check(list);
          }}
        />
      </div>
      {sample && !checking && (
        <div className="row">
          <button type="button" className="btn btn-navy" onClick={() => check(sample())}>
            <FolderOpen size={20} aria-hidden /> Use a sample folder
          </button>
          <span className="muted">Made-up reports mixed in with other files, checked the same way as real ones.</span>
        </div>
      )}
      {error && (
        <p className="error" role="alert">
          {error}
        </p>
      )}
      <p className="small muted">Have a staff list? Save it as CSV in the same folder and we’ll take emails, roles and teams from it.</p>
    </GlassCard>
  );
}

function RowCard({ row: r, people, saving, onEdit, onRemove }: { row: Row; people: Person[]; saving: boolean; onEdit: (c: Partial<Row>) => void; onRemove: () => void }) {
  const need = (Object.keys(LABEL) as Field[]).filter((f) => !r.v[f].trim());
  const fields = r.open ? (Object.keys(LABEL) as Field[]) : r.ask;
  const guess = !r.v.email && r.v.name ? suggestEmail(r.v.name, people) : '';
  const set = (f: Field, value: string) => {
    const v = { ...r.v, [f]: value };
    // A name typed in by hand can turn out to be someone who already has a card.
    onEdit(f === 'name' ? { v, match: people.find((p) => sameName(p.name, value)) ?? null } : { v });
  };
  const older = r.match?.testDate && r.v.testDate && r.v.testDate < r.match.testDate;
  if (r.state === 'saved')
    return (
      <GlassCard className="pad-sm row" style={{ flexWrap: 'nowrap' }}>
        <CheckCircle2 size={26} color="#0E9F6E" aria-hidden /> <strong style={{ color: 'var(--navy)' }}>{r.v.name}</strong> saved
      </GlassCard>
    );
  return (
    <GlassCard className="pad stack">
      <div className={s.head}>
        <Avatar name={r.v.name || '?'} ranking={r.report.parsed.ranking} photo={r.match?.photo} size={64} />
        <div className="stack" style={{ gap: 4 }}>
          <h3>{r.v.name || 'Who is this?'}</h3>
          <span className="small muted clip" title={r.report.path}>
            {r.report.file.name}
            {r.v.testDate && ` · ${formatDate(r.v.testDate)}`}
          </span>
        </div>
        <div className={s.side}>
          <span className={s.pill} data-ok={!need.length || undefined}>
            {need.length ? `${need.length} to add` : 'Ready'}
          </span>
          <button type="button" className={s.icon} aria-label={`Edit all details for ${r.v.name || 'this report'}`} title="Edit all details" aria-pressed={r.open} disabled={saving} onClick={() => onEdit({ open: !r.open })}>
            <Pencil size={18} aria-hidden />
          </button>
          <button type="button" className={s.icon} aria-label={`Leave out ${r.v.name || 'this report'}`} title="Leave this one out" disabled={saving} onClick={onRemove}>
            <X size={20} aria-hidden />
          </button>
        </div>
      </div>
      <div className="chips">
        {r.report.parsed.ranking.slice(0, 5).map((t, i) => (
          <ThemeChip key={t} name={t} rank={i + 1} />
        ))}
      </div>
      {(r.match || r.older.length > 0) && (
        <div className="stack" style={{ gap: 6 }}>
          {r.match && (
            <p className={s.note}>
              {older ? `${r.match.name} already has newer results, so this report goes into their history.` : `${r.match.name} is already in the hub. This updates their card and keeps the earlier result in their history.`}{' '}
              <button type="button" className={s.inline} onClick={() => onEdit({ match: null, v: { ...r.v, email: '' }, ask: [...new Set<Field>([...r.ask, 'email'])] })}>
                It’s someone else
              </button>
            </p>
          )}
          {r.older.map((o, i) => (
            <p key={i} className={s.note}>
              We also found an earlier report from {formatDate(o.parsed!.testDate)}. It goes into their history.
            </p>
          ))}
        </div>
      )}
      {fields.length > 0 && (
        <div className="stack" style={{ gap: 14 }}>
          {!r.open && <span className="label">We couldn’t find {listOf(r.ask.map((f) => (f === 'name' ? 'a name' : `their ${DETAIL_LABEL[f]}`)))}. Do you know?</span>}
          <div className={s.fields}>
            {fields.map((f) => (
              <label key={f} className="field">
                <span>{LABEL[f]}</span>
                <input
                  className={`input ${r.v[f].trim() ? '' : 'needs'}`}
                  type={f === 'email' ? 'email' : f === 'testDate' ? 'date' : 'text'}
                  value={r.v[f]}
                  list={f === 'team' ? 'import-teams' : f === 'role' ? 'import-roles' : undefined}
                  max={f === 'testDate' ? new Date().toISOString().slice(0, 10) : undefined}
                  disabled={saving}
                  onChange={(e) => set(f, e.target.value)}
                />
                {f === 'email' && guess && (
                  <button type="button" className={s.inline} onClick={() => set('email', guess)}>
                    Use {guess}
                  </button>
                )}
              </label>
            ))}
          </div>
        </div>
      )}
      {r.error && (
        <p className="error" role="alert">
          {r.error}
        </p>
      )}
    </GlassCard>
  );
}
