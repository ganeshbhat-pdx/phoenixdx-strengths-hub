'use client';
import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { motion, AnimatePresence } from 'motion/react';
import styles from './login.module.css';

export default function LoginForm({ next, domains }: { next: string; domains: string[] }) {
  const router = useRouter();
  const [mode, setMode] = useState<'signin' | 'register'>('signin');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError('');
    const res = await fetch(mode === 'signin' ? '/api/auth/login' : '/api/auth/register', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name, email, password }),
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      setError(data.error ?? 'Something went wrong. Please try again.');
      setBusy(false);
      return;
    }
    router.push(next);
    router.refresh();
  }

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
        <p className={styles.sub}>See how our talents connect across PhoenixDX.</p>
      </div>

      <div className={styles.segment} role="tablist" aria-label="Choose how to continue">
        {(['signin', 'register'] as const).map((m) => (
          <button
            key={m}
            role="tab"
            type="button"
            aria-selected={mode === m}
            className={`${styles.segBtn} ${mode === m ? styles.segOn : ''}`}
            onClick={() => {
              setMode(m);
              setError('');
            }}
          >
            {mode === m && <motion.span layoutId="seg" className={styles.segPill} transition={{ type: 'spring', stiffness: 500, damping: 38 }} />}
            <span>{m === 'signin' ? 'Sign in' : 'Create account'}</span>
          </button>
        ))}
      </div>

      <form onSubmit={submit} className={styles.form}>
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
        <label className={styles.field}>
          <span>Password</span>
          <input
            className={styles.input}
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            autoComplete={mode === 'signin' ? 'current-password' : 'new-password'}
            minLength={mode === 'register' ? 10 : undefined}
            required
          />
          {mode === 'register' && <small className={styles.hint}>At least 10 characters.</small>}
        </label>
        {error && (
          <p className={styles.error} role="alert">
            {error}
          </p>
        )}
        <button className="btn btn-primary btn-lg" disabled={busy} type="submit">
          {busy ? 'One moment…' : mode === 'signin' ? 'Sign in' : 'Create account'}
        </button>
      </form>
      <p className={styles.foot}>Internal to PhoenixDX. Only colleagues who sign in can see results.</p>
    </motion.div>
  );
}
