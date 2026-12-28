'use client';
import { useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { motion, AnimatePresence } from 'motion/react';
import { Camera, UploadCloud, FileCheck2, FileText, ListOrdered, Trash2 } from 'lucide-react';
import { THEMES, findTheme } from '@/lib/strengths';
import GlassCard from './GlassCard';
import ThemeChip from './ThemeChip';
import Avatar from './Avatar';
import Liquid from './Liquid';
import { squarePhoto } from '@/lib/photo';

export interface ProfileValues {
  name: string;
  email: string;
  role: string;
  team: string;
  testDate: string;
  ranking: string[];
  chapter?: string;
  manager?: string;
}

interface Props {
  mode: 'new' | 'edit';
  employeeId?: number;
  initial: ProfileValues;
  onBehalf?: boolean;
  teams: string[];
  roles: string[];
  hasReport?: boolean;
  photo?: string | null;
  /** People managing their own card: the email stays the one they signed in with. */
  lockEmail?: boolean;
  /** Admins keep the org chart details. */
  org?: { chapters: string[]; managers: { name: string; email: string }[] };
  /** Demo only: supplies a made-up report so the upload can be shown without a real one. */
  sampleReport?: () => File;
}

const EASE = [0.22, 1, 0.36, 1] as const;

export default function ProfileForm({ mode, employeeId, initial, onBehalf, teams, roles, hasReport, photo, lockEmail, org, sampleReport }: Props) {
  const router = useRouter();
  const [v, setV] = useState<ProfileValues>(initial);
  const [file, setFile] = useState<File | null>(null);
  const [parsing, setParsing] = useState(false);
  const [manual, setManual] = useState(false);
  const [manualTop, setManualTop] = useState<string[]>(initial.ranking.slice(0, 5).concat(Array(5).fill('')).slice(0, 5));
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [busy, setBusy] = useState(false);
  const [drag, setDrag] = useState(false);
  const [confirming, setConfirming] = useState(false);
  const [pic, setPic] = useState<{ url: string; blob: Blob | null } | null>(photo ? { url: photo, blob: null } : null);
  const [picError, setPicError] = useState('');
  const picInput = useRef<HTMLInputElement>(null);
  const input = useRef<HTMLInputElement>(null);
  // Finishing a card someone else started: point at what's still missing.
  const needs = (k: 'role' | 'team' | 'testDate') => (mode === 'edit' && !v[k] ? 'input needs' : 'input');
  const set = (k: keyof ProfileValues) => (e: React.ChangeEvent<HTMLInputElement>) => setV({ ...v, [k]: e.target.value });

  async function pick(f: File | undefined | null) {
    if (!f) return;
    setError('');
    setNotice('');
    setFile(f);
    setParsing(true);
    const body = new FormData();
    body.set('report', f);
    const res = await fetch('/api/parse', { method: 'POST', body });
    const data = await res.json().catch(() => ({}));
    setParsing(false);
    if (!res.ok) {
      setError(data.error ?? 'We couldn’t read that file.');
      setFile(null);
      setManual(true);
      return;
    }
    setManual(false);
    setV((cur) => ({
      ...cur,
      ranking: data.ranking,
      name: cur.name || data.name || '',
      testDate: data.testDate || cur.testDate,
    }));
    setNotice(
      data.ranking.length === 34
        ? 'All 34 themes found. Check the details below, then save.'
        : `Found your top ${data.ranking.length} themes. Check the details below, then save.`,
    );
  }

  async function choosePic(f: File | undefined) {
    if (!f) return;
    setPicError('');
    try {
      setPic(await squarePhoto(f));
    } catch {
      setPicError('That picture couldn’t be opened. Try a JPG or PNG.');
    }
  }

  async function save(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    let ranking = v.ranking;
    if (manual) {
      if (manualTop.some((t) => !t) || new Set(manualTop).size !== 5) {
        setError('Pick five different themes, in order.');
        return;
      }
      ranking = manualTop;
    }
    if (!file && ranking.length < 5) {
      setError('Upload your CliftonStrengths PDF, or enter your top five by hand.');
      return;
    }
    setBusy(true);
    const body = new FormData();
    body.set('name', v.name);
    body.set('email', v.email);
    body.set('role', v.role);
    body.set('team', v.team);
    body.set('testDate', v.testDate);
    if (file) body.set('report', file);
    if (!file || manual) body.set('ranking', JSON.stringify(ranking));
    if (onBehalf) body.set('onBehalf', '1');
    if (pic?.blob) body.set('photo', new File([pic.blob], 'photo.jpg', { type: 'image/jpeg' }));
    else if (photo && !pic) body.set('photo', 'none');
    if (org) {
      body.set('chapter', v.chapter ?? '');
      body.set('manager', v.manager ?? '');
    }
    const res = await fetch(mode === 'new' ? '/api/employees' : `/api/employees/${employeeId}`, {
      method: mode === 'new' ? 'POST' : 'PATCH',
      body,
    });
    const data = await res.json().catch(() => ({}));
    setBusy(false);
    if (!res.ok) {
      setError(data.error ?? 'Something went wrong. Please try again.');
      return;
    }
    router.push(`/people/${data.id}`);
    router.refresh();
  }

  async function remove() {
    if (!employeeId) return;
    const res = await fetch(`/api/employees/${employeeId}`, { method: 'DELETE' });
    if (res.ok) {
      router.push('/directory');
      router.refresh();
    } else setError('Couldn’t remove the profile.');
  }

  const ranking = manual ? manualTop.filter(Boolean) : v.ranking;

  return (
    <form onSubmit={save} className="stack" style={{ gap: 'var(--gap)' }}>
      <GlassCard className="pad stack">
        <div className="spread">
          <h2>1. {onBehalf ? 'Their' : 'Your'} CliftonStrengths report</h2>
          <button type="button" className="btn btn-glass" onClick={() => setManual((m) => !m)}>
            <ListOrdered size={20} aria-hidden /> {manual ? 'Upload a PDF instead' : 'Enter top five by hand'}
          </button>
        </div>

        {!manual && (
          <motion.div
            role="button"
            tabIndex={0}
            aria-label="Upload your CliftonStrengths PDF"
            onClick={() => input.current?.click()}
            onKeyDown={(e) => (e.key === 'Enter' || e.key === ' ') && input.current?.click()}
            onDragOver={(e) => {
              e.preventDefault();
              setDrag(true);
            }}
            onDragLeave={() => setDrag(false)}
            onDrop={(e) => {
              e.preventDefault();
              setDrag(false);
              pick(e.dataTransfer.files?.[0]);
            }}
            animate={{ scale: drag ? 1.015 : 1 }}
            style={{
              position: 'relative',
              overflow: 'hidden',
              borderRadius: 24,
              padding: '44px 24px',
              textAlign: 'center',
              cursor: 'pointer',
              border: `2px dashed ${drag ? 'var(--link)' : 'rgba(5,19,39,.2)'}`,
              background: drag ? 'rgba(53,116,227,.07)' : 'rgba(255,255,255,.55)',
            }}
          >
            <Liquid active={parsing || drag} />
            <div style={{ position: 'relative', display: 'grid', gap: 10, justifyItems: 'center' }}>
              {file && !parsing ? <FileCheck2 size={48} color="#0E9F6E" aria-hidden /> : <UploadCloud size={48} color="#051327" aria-hidden />}
              <strong style={{ fontSize: '1.2rem', color: 'var(--navy)' }}>
                {parsing ? 'Reading your report…' : file ? file.name : 'Drop your PDF here, or click to choose'}
              </strong>
              <span className="muted">
                {mode === 'edit' && hasReport && !file
                  ? 'A report is already on file. Add a new one any time: the earlier result stays in the history.'
                  : 'Use the “CliftonStrengths 34” or “Top 5” PDF from Gallup.'}
              </span>
            </div>
            <input ref={input} type="file" accept="application/pdf,.pdf" hidden onChange={(e) => pick(e.target.files?.[0])} />
          </motion.div>
        )}

        {!manual && sampleReport && !file && (
          <div className="row">
            <button type="button" className="btn btn-navy" onClick={() => pick(sampleReport())}>
              <FileText size={20} aria-hidden /> Use a sample report
            </button>
            <span className="muted">A made-up PDF, read the same way as a real one.</span>
          </div>
        )}

        {manual && (
          <div className="grid-2" style={{ gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))' }}>
            {manualTop.map((val, i) => (
              <label key={i} className="field">
                <span>Theme {i + 1}</span>
                <select
                  className="select"
                  value={val}
                  onChange={(e) => {
                    const next = [...manualTop];
                    next[i] = e.target.value;
                    setManualTop(next);
                  }}
                  style={val ? { borderColor: findTheme(val)?.colour } : undefined}
                >
                  <option value="">Choose a theme</option>
                  {THEMES.map((t) => (
                    <option key={t.name} disabled={manualTop.includes(t.name) && val !== t.name}>
                      {t.name}
                    </option>
                  ))}
                </select>
              </label>
            ))}
          </div>
        )}

        <AnimatePresence>
          {notice && (
            <motion.p className="success" role="status" initial={{ opacity: 0, y: -6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}>
              {notice}
            </motion.p>
          )}
        </AnimatePresence>

        {ranking.length >= 5 && (
          <div className="stack" style={{ gap: 12 }}>
            <span className="label">{ranking.length > 5 ? 'Full ranking' : 'Top five'}</span>
            <div className="chips">
              {ranking.map((t, i) => (
                <motion.span key={t} initial={{ opacity: 0, scale: 0.6 }} animate={{ opacity: 1, scale: 1 }} transition={{ delay: i * 0.025, ease: EASE }}>
                  <ThemeChip name={t} rank={i + 1} size={i < 5 ? 'lg' : 'md'} />
                </motion.span>
              ))}
            </div>
          </div>
        )}
      </GlassCard>

      <GlassCard className="pad stack">
        <h2>2. About {onBehalf ? 'them' : 'you'}</h2>
        <div className="row" style={{ gap: 20 }}>
          <Avatar name={v.name || '?'} ranking={v.ranking} photo={pic?.url} size={92} />
          <div className="stack" style={{ gap: 8 }}>
            <div className="row" style={{ gap: 10 }}>
              <button type="button" className="btn btn-glass" onClick={() => picInput.current?.click()}>
                <Camera size={20} aria-hidden /> {pic ? 'Change photo' : 'Add a photo'}
              </button>
              {pic && (
                <button type="button" className="btn btn-glass" onClick={() => setPic(null)}>
                  Remove photo
                </button>
              )}
            </div>
            <small className="hint">{picError || 'Optional. We’ll crop it to a circle.'}</small>
          </div>
          <input ref={picInput} type="file" accept="image/*" hidden aria-label="Profile photo" onChange={(e) => (choosePic(e.target.files?.[0]), (e.target.value = ''))} />
        </div>
        <div className="grid-2">
          <label className="field">
            <span>Full name</span>
            <input className="input" value={v.name} onChange={set('name')} required autoComplete="name" />
          </label>
          <label className="field">
            <span>Company email</span>
            <input className="input" type="email" value={v.email} onChange={set('email')} required={!onBehalf} readOnly={lockEmail} placeholder={lockEmail ? undefined : 'name@phoenix-dx.com'} />
            {lockEmail ? <small className="hint">The email you sign in with.</small> : onBehalf && <small className="hint">They sign in with this to edit their own card.</small>}
          </label>
          <label className="field">
            <span>Role</span>
            <input className={needs('role')} value={v.role} onChange={set('role')} required={!onBehalf} list="roles" placeholder="For example, Senior Developer" />
            <datalist id="roles">
              {roles.map((r) => (
                <option key={r} value={r} />
              ))}
            </datalist>
          </label>
          <label className="field">
            <span>Team</span>
            <input className={needs('team')} value={v.team} onChange={set('team')} required={!onBehalf} list="teams" placeholder="For example, Delivery" />
            <datalist id="teams">
              {teams.map((t) => (
                <option key={t} value={t} />
              ))}
            </datalist>
          </label>
          <label className="field">
            <span>Date of the assessment</span>
            <input className={needs('testDate')} type="date" value={v.testDate} onChange={set('testDate')} max={new Date().toISOString().slice(0, 10)} />
            <small className="hint">Filled in from the report when we can find it.</small>
          </label>
          {org && (
            <>
              <label className="field">
                <span>Chapter</span>
                <input className="input" value={v.chapter ?? ''} onChange={set('chapter')} list="chapters" placeholder="For example, Dev: Mobile" />
                <datalist id="chapters">
                  {org.chapters.map((c) => (
                    <option key={c} value={c} />
                  ))}
                </datalist>
              </label>
              <label className="field">
                <span>Reports to</span>
                <select className="select" value={v.manager ?? ''} onChange={(e) => setV({ ...v, manager: e.target.value })}>
                  <option value="">No one, or not known</option>
                  {org.managers.map((m) => (
                    <option key={m.email} value={m.email}>
                      {m.name}
                    </option>
                  ))}
                </select>
              </label>
            </>
          )}
        </div>
      </GlassCard>

      {error && (
        <p className="error" role="alert">
          {error}
        </p>
      )}

      <div className="spread">
        {mode === 'edit' ? (
          confirming ? (
            <div className="row" role="alertdialog" aria-label="Remove profile">
              <strong style={{ color: 'var(--navy)' }}>Remove this profile and its report? This can’t be undone.</strong>
              <button type="button" className="btn btn-danger" onClick={remove}>
                Yes, remove it
              </button>
              <button type="button" className="btn btn-glass" onClick={() => setConfirming(false)}>
                Keep it
              </button>
            </div>
          ) : (
            <button type="button" className="btn btn-danger" onClick={() => setConfirming(true)}>
              <Trash2 size={18} aria-hidden /> Remove profile
            </button>
          )
        ) : (
          <span className="muted small">{onBehalf ? 'Leave anything you don’t know. They can fill it in when they sign in.' : 'Your report is visible only to colleagues who sign in.'}</span>
        )}
        <button className="btn btn-primary btn-lg" type="submit" disabled={busy || parsing}>
          {busy ? 'Saving…' : mode === 'new' ? 'Save and add to the hub' : 'Save changes'}
        </button>
      </div>
    </form>
  );
}
