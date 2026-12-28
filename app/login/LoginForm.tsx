'use client';
import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { motion, AnimatePresence } from 'motion/react';
import {
  createUserWithEmailAndPassword,
  sendEmailVerification,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  signOut,
  updateProfile,
  type User,
} from 'firebase/auth';
import { clientAuth } from '@/lib/firebase-client';
import styles from './login.module.css';

type Mode = 'signin' | 'register' | 'reset';

const FRIENDLY: Record<string, string> = {
  'auth/invalid-credential': 'That email and password don’t match an account.',
  'auth/wrong-password': 'That email and password don’t match an account.',
  'auth/user-not-found': 'That email and password don’t match an account.',
  'auth/email-already-in-use': 'An account with that email already exists. Try signing in.',
  'auth/weak-password': 'Choose a password with at least 10 characters.',
  'auth/invalid-email': 'Enter a valid work email address.',
  'auth/too-many-requests': 'Too many attempts. Please wait a few minutes and try again.',
  'auth/network-request-failed': 'We couldn’t reach the sign-in service. Check your connection and try again.',
};

function friendly(e: unknown): string {
  const code = (e as { code?: string })?.code ?? '';
  return FRIENDLY[code] ?? (e instanceof Error && !code ? e.message : 'Something went wrong. Please try again.');
}

export default function LoginForm({ next, domains, demo }: { next: string; domains: string[]; demo?: { name: string; email: string; label: string; note: string }[] }) {
  const router = useRouter();
  const [mode, setMode] = useState<Mode>('signin');
  const [name, setName] = useState(demo?.[0].name ?? '');
  const [email, setEmail] = useState(demo?.[0].email ?? '');
  const [password, setPassword] = useState(demo ? 'demo-only-password' : '');
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [unverified, setUnverified] = useState<User | null>(null);
  const [busy, setBusy] = useState(false);

  const domainOk = (e: string) => !domains.length || domains.includes(e.trim().toLowerCase().split('@')[1] ?? '');
  const workEmailMsg = `Use your work email (${domains.map((d) => '@' + d).join(' or ')}).`;

  function switchMode(m: Mode) {
    setMode(m);
    setError('');
    setNotice('');
    setUnverified(null);
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError('');
    setNotice('');
    setUnverified(null);
    try {
      const auth = clientAuth();
      const addr = email.trim().toLowerCase();
      if (mode !== 'reset' && !domainOk(addr)) throw new Error(workEmailMsg);

      if (mode === 'reset') {
        await sendPasswordResetEmail(auth, addr);
        setNotice(demo ? 'The live site would now email a reset link. For this demo, go back and sign in.' : `If ${addr} has an account, a link to choose a new password is on its way.`);
      } else if (mode === 'register') {
        if (name.trim().length < 2) throw new Error('Enter your full name.');
        if (password.length < 10) throw new Error('Choose a password with at least 10 characters.');
        const cred = await createUserWithEmailAndPassword(auth, addr, password);
        await updateProfile(cred.user, { displayName: name.trim() });
        await sendEmailVerification(cred.user);
        await signOut(auth);
        setMode('signin');
        setNotice(demo ? 'The live site would now email a link to confirm your address. For this demo, just sign in.' : `Nearly there. We’ve emailed a link to ${addr}. Click it to confirm your address, then sign in here.`);
      } else {
        const cred = await signInWithEmailAndPassword(auth, addr, password);
        await cred.user.reload();
        if (!cred.user.emailVerified) {
          setUnverified(cred.user);
          throw new Error('Please confirm your email first. Check your inbox (and junk folder) for the link.');
        }
        const idToken = await cred.user.getIdToken(true);
        const res = await fetch('/api/auth/session', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ idToken, name: cred.user.displayName }),
        });
        await signOut(auth);
        const data = await res.json().catch(() => ({}));
        if (!res.ok) throw new Error(data.error ?? 'Something went wrong. Please try again.');
        router.push(next);
        router.refresh();
        return;
      }
    } catch (err) {
      setError(friendly(err));
    }
    setBusy(false);
  }

  async function resend() {
    if (!unverified) return;
    try {
      await sendEmailVerification(unverified);
      setError('');
      setNotice('We’ve sent the link again. It can take a minute to arrive.');
    } catch (err) {
      setError(friendly(err));
    }
  }

  const label = mode === 'signin' ? 'Sign in' : mode === 'register' ? 'Create account' : 'Email me a reset link';

  return (
    <motion.div
      className={`glass dark ${styles.card}`}
      initial={{ opacity: 0, y: 24, scale: 0.98, filter: 'blur(8px)' }}
      animate={{ opacity: 1, y: 0, scale: 1, filter: 'blur(0px)' }}
      transition={{ duration: 0.9, ease: [0.22, 1, 0.36, 1] }}
    >
      <img src="/brand/PhoenixDX_logo_negative.png" alt="PhoenixDX" className={styles.logo} />
      <div>
        <h1 className={styles.title}>Strengths Hub</h1>
        <p className={styles.sub}>{mode === 'reset' ? 'Choose a new password.' : 'See how our talents connect across PhoenixDX.'}</p>
      </div>

      {mode !== 'reset' && (
        <div className={styles.segment} role="tablist" aria-label="Choose how to continue">
          {(['signin', 'register'] as const).map((m) => (
            <button key={m} role="tab" type="button" aria-selected={mode === m} className={`${styles.segBtn} ${mode === m ? styles.segOn : ''}`} onClick={() => switchMode(m)}>
              {mode === m && <motion.span layoutId="seg" className={styles.segPill} transition={{ type: 'spring', stiffness: 500, damping: 38 }} />}
              <span>{m === 'signin' ? 'Sign in' : 'Create account'}</span>
            </button>
          ))}
        </div>
      )}

      <form onSubmit={submit} className={styles.form}>
        {demo && mode === 'signin' && (
          <fieldset className={styles.who}>
            <legend>Try it as</legend>
            {demo.map((d) => (
              <label key={d.email} data-on={d.email === email || undefined}>
                <input type="radio" name="who" checked={d.email === email} onChange={() => (setName(d.name), setEmail(d.email))} />
                <strong>{d.label}</strong>
                <small>{d.note}</small>
              </label>
            ))}
          </fieldset>
        )}
        <AnimatePresence initial={false}>
          {mode === 'register' && (
            <motion.label
              className={styles.field}
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: 'auto' }}
              exit={{ opacity: 0, height: 0 }}
              transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
            >
              <span>Full name</span>
              <input className={styles.input} value={name} onChange={(e) => setName(e.target.value)} autoComplete="name" required />
            </motion.label>
          )}
        </AnimatePresence>
        <label className={styles.field}>
          <span>Work email</span>
          <input
            className={styles.input}
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            autoComplete="email"
            placeholder={domains[0] ? `name@${domains[0]}` : 'name@company.com'}
            required
          />
        </label>
        {mode !== 'reset' && (
          <label className={styles.field}>
            <span>Password</span>
            <input
              className={styles.input}
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              readOnly={!!demo}
              autoComplete={mode === 'signin' ? 'current-password' : 'new-password'}
              minLength={mode === 'register' ? 10 : undefined}
              required
            />
            {mode === 'register' && <small className={styles.hint}>At least 10 characters. We’ll email you a link to confirm your address.</small>}
          </label>
        )}
        {notice && (
          <p className={styles.notice} role="status">
            {notice}
          </p>
        )}
        {error && (
          <p className={styles.error} role="alert">
            {error}
          </p>
        )}
        {unverified && (
          <button type="button" className="btn btn-glass" onClick={resend}>
            Send the confirmation email again
          </button>
        )}
        <button className="btn btn-primary btn-lg" disabled={busy} type="submit">
          {busy ? 'One moment…' : label}
        </button>
        {mode === 'signin' && (
          <button type="button" className={styles.link} onClick={() => switchMode('reset')}>
            Forgotten your password?
          </button>
        )}
        {mode === 'reset' && (
          <button type="button" className={styles.link} onClick={() => switchMode('signin')}>
            Back to sign in
          </button>
        )}
      </form>
      <p className={styles.foot}>{demo ? 'Demo sign-in, already filled in. Nothing is checked or sent, and everyone inside is made up.' : 'Internal to PhoenixDX. Only colleagues who sign in can see results.'}</p>
    </motion.div>
  );
}
