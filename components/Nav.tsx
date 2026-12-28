'use client';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { motion } from 'motion/react';
import { Home, Users, LayoutGrid, Sparkles, Network, LogOut, ShieldCheck } from 'lucide-react';
import styles from './nav.module.css';

const LINKS = [
  { href: '/', label: 'Home', icon: Home },
  { href: '/directory', label: 'Directory', icon: Users },
  { href: '/hub', label: 'Hub', icon: LayoutGrid },
  { href: '/match', label: 'Match', icon: Sparkles },
  { href: '/constellation', label: 'Constellation', icon: Network },
];

export default function Nav({ userName, isAdmin = false, extra }: { userName: string; isAdmin?: boolean; extra?: React.ReactNode }) {
  const path = usePathname();
  const router = useRouter();
  const active = (href: string) => (href === '/' ? path === '/' : path.startsWith(href) || (href === '/directory' && path.startsWith('/people')));

  async function signOut() {
    await fetch('/api/auth/logout', { method: 'POST' });
    router.push('/login');
    router.refresh();
  }

  return (
    <header className={styles.bar}>
      <nav className={`${styles.nav} ${isAdmin ? styles.six : ''} glass`} aria-label="Main">
        <Link href="/" className={styles.brand} aria-label="Strengths Hub home">
          <img src="/brand/pdx-icon.png" alt="" width={30} height={26} />
          <span>
            <strong>PhoenixDX</strong> <span className={styles.brandSub}>Strengths</span>
          </span>
        </Link>
        <ul className={styles.links}>
          {[...LINKS, ...(isAdmin ? [{ href: '/hr', label: 'HR tools', icon: ShieldCheck }] : [])].map(({ href, label, icon: Icon }) => {
            const on = active(href);
            return (
              <li key={href}>
                <Link href={href} className={`${styles.link} ${on ? styles.on : ''}`} aria-current={on ? 'page' : undefined}>
                  {on && (
                    <motion.span
                      layoutId="nav-pill"
                      className={styles.pill}
                      transition={{ type: 'spring', stiffness: 420, damping: 34 }}
                    />
                  )}
                  <Icon size={20} strokeWidth={2} aria-hidden />
                  <span className={styles.label}>{label}</span>
                </Link>
              </li>
            );
          })}
        </ul>
        <div className={styles.user}>
          {extra ?? <span className={styles.userName}>{userName.split(' ')[0]}</span>}
          <button className={`${styles.signout} nav-signout`} onClick={signOut} aria-label="Sign out" title="Sign out">
            <LogOut size={20} strokeWidth={2} aria-hidden />
            <span className={styles.label}>Sign out</span>
          </button>
        </div>
      </nav>
    </header>
  );
}
