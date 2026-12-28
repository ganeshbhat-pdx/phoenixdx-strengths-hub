import { useEffect, type ReactNode } from 'react';
import { createRoot } from 'react-dom/client';
import { AnimatePresence, MotionConfig, motion } from 'motion/react';
import { Home, Users, LayoutGrid, Sparkles, Network, MessageCircle, PanelsTopLeft, FolderSync, RefreshCw, X } from 'lucide-react';
import '@/app/globals.css';
import './plugin.css';
import navCss from '@/components/nav.module.css';
import LiquidBackground from '@/components/LiquidBackground';
import GlassCard from '@/components/GlassCard';
import Avatar from '@/components/Avatar';
import DirectoryView from '@/app/(app)/directory/DirectoryView';
import HubView from '@/app/(app)/hub/HubView';
import MatchView from '@/app/(app)/match/MatchView';
import Constellation from '@/app/(app)/constellation/Constellation';
import { RouterProvider, useRoute } from './shims/router';
import Link from './shims/next-link';
import { HubProvider, useAgo, useHub } from './lib/data';
import { BoardProvider } from './lib/board';
import { cleanCard, type CardSpec } from './lib/cards';
import HomeView from './views/HomeView';
import PersonView from './views/PersonView';
import AskView from './views/AskView';
import BoardView from './views/BoardView';
import DataView from './views/DataView';
import Card, { isWide } from './views/Card';

const LINKS = [
  { href: '/', label: 'Home', icon: Home },
  { href: '/ask', label: 'Ask', icon: MessageCircle },
  { href: '/board', label: 'Dashboard', icon: PanelsTopLeft },
  { href: '/directory', label: 'Directory', icon: Users },
  { href: '/hub', label: 'Hub', icon: LayoutGrid },
  { href: '/match', label: 'Match', icon: Sparkles },
  { href: '/constellation', label: 'Constellation', icon: Network },
];

function Nav({ path }: { path: string }) {
  const { cfg } = useHub();
  return (
    <header className={navCss.bar}>
      <nav className={`${navCss.nav} glass plugin-nav`} aria-label="Main">
        <Link href="/" className={navCss.brand} aria-label="Strengths Hub home">
          <img src="/brand/pdx-icon.png" alt="" width={30} height={26} />
          <span className="brand-words"><strong>PhoenixDX</strong> <span className={navCss.brandSub}>Strengths</span></span>
        </Link>
        <ul className={navCss.links}>
          {LINKS.map(({ href, label, icon: Icon }) => {
            const on = path === href || (href === '/directory' && path.startsWith('/people'));
            return (
              <li key={href}>
                <Link href={href} className={`${navCss.link} ${on ? navCss.on : ''}`} aria-current={on ? 'page' : undefined} aria-label={label} title={label}>
                  {on && <motion.span layoutId="nav-pill" className={navCss.pill} transition={{ type: 'spring', stiffness: 420, damping: 34 }} />}
                  <Icon size={20} strokeWidth={2} aria-hidden />
                  <span className={navCss.label}>{label}</span>
                </Link>
              </li>
            );
          })}
        </ul>
        <Link href="/data" className={`data-link ${path === '/data' ? 'on' : ''}`} aria-label="Where the results come from" title="Where the results come from">
          <FolderSync size={20} aria-hidden /> <i className={cfg.mode} aria-hidden />
        </Link>
      </nav>
    </header>
  );
}

function StatusLine() {
  const { cfg, checkedAt, busy, refresh, problem, status } = useHub();
  const ago = useAgo(checkedAt);
  if (cfg.mode === 'demo') return <p className="status-line">Demo with made-up people and a simulated Drive folder. <Link href="/data">Add a report</Link></p>;
  if (status !== 'ready') return null;
  return (
    <p className="status-line">
      {problem ? `${problem.title}. Showing results from ${ago}.` : `Live from Google Drive, checked ${ago}.`}
      <button onClick={refresh} disabled={busy}><RefreshCw size={15} aria-hidden /> {busy ? 'Checking' : 'Check now'}</button>
    </p>
  );
}

function Toast() {
  const { arrival, clearArrival } = useHub();
  useEffect(() => {
    if (!arrival) return;
    const t = setTimeout(clearArrival, 9000);
    return () => clearTimeout(t);
  }, [arrival, clearArrival]);
  return (
    <div className="toast-spot" role="status">
      <AnimatePresence>
        {arrival && (
          <motion.div className="glass toast" initial={{ opacity: 0, y: 40, scale: 0.9 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0, y: 20 }} transition={{ type: 'spring', stiffness: 260, damping: 22 }}>
            <Avatar name={arrival.name} ranking={arrival.ranking} size={52} />
            <div>
              <strong>{arrival.name} just joined the hub</strong>
              <div className="small">Leads with {arrival.ranking.slice(0, 2).join(' and ')}. <Link href={`/people/${arrival.id}`} onClick={clearArrival}>See profile</Link></div>
            </div>
            <button aria-label="Dismiss" onClick={clearArrival}><X size={18} /></button>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

function Gate({ children }: { children: ReactNode }) {
  const { status, problem, people, refresh, cfg } = useHub();
  if (status === 'loading')
    return (
      <div className="gate" role="status">
        <motion.div className="gate-orb" animate={{ scale: [1, 1.15, 1] }} transition={{ duration: 2, repeat: Infinity }} />
        <h2>Reading the Strengths folder</h2>
        <p>Claude may ask you to allow this page to use {cfg.connector}. Choose Allow to see the results.</p>
      </div>
    );
  if (status === 'error' && problem)
    return (
      <GlassCard className="pad stack" style={{ maxWidth: 680 }}>
        <h2>{problem.title}</h2>
        <p>{problem.body}</p>
        <button className="btn btn-primary" style={{ justifySelf: 'start' }} onClick={refresh}>Try again</button>
      </GlassCard>
    );
  if (!people.length)
    return (
      <GlassCard className="pad stack" style={{ maxWidth: 680 }}>
        <h2>The folder has no results yet</h2>
        <p>Add CliftonStrengths PDFs to the Strengths folder in Drive, or add people to the “{cfg.register}” spreadsheet. They’ll appear here by themselves.</p>
        <button className="btn btn-primary" style={{ justifySelf: 'start' }} onClick={refresh}>Check again</button>
      </GlassCard>
    );
  return <>{children}</>;
}

function View({ href }: { href: string }) {
  const { people } = useHub();
  const [path, query = ''] = href.split('?');
  const q = new URLSearchParams(query);
  const person = path.match(/^\/people\/(\d+)/);
  if (person) return <PersonView id={Number(person[1])} />;
  switch (path) {
    case '/ask': return <AskView first={q.get('q') ?? undefined} />;
    case '/board': return <BoardView />;
    case '/data':
    case '/directory/new': return <DataView />;
    case '/directory': return <DirectoryView people={people} myId={null} isAdmin={false} />;
    case '/hub': return <HubView key={query} people={people} syncUrl={false} initial={{ view: q.get('view') ?? undefined, theme: q.get('theme') ?? undefined, domain: q.get('domain') ?? undefined }} />;
    case '/match': return <MatchView people={people} myId={null} startId={Number(q.get('for')) || people[0]?.id || null} />;
    case '/constellation': return <Constellation people={people} myId={null} />;
    default: return <HomeView />;
  }
}

function Single({ title, subtitle, cards }: { title: string; subtitle?: string; cards: CardSpec[] }) {
  const ok = cards.map(cleanCard).filter((c): c is CardSpec => !!c);
  return (
    <div className="stack" style={{ gap: 28 }}>
      <div className="stack" style={{ gap: 10 }}>
        <h1>{title}</h1>
        {subtitle && <p className="lede">{subtitle}</p>}
      </div>
      <Gate>
        <div className="board">{ok.map((c, i) => <div key={i} className={isWide(c) || ok.length === 1 ? 'wide' : ''}><Card spec={c} /></div>)}</div>
      </Gate>
    </div>
  );
}

function App() {
  const { href } = useRoute();
  const { cfg } = useHub();
  const path = href.split('?')[0];
  const d = cfg.dashboard;
  const single = d && !path.startsWith('/people');
  return (
    <>
      <LiquidBackground />
      {!d && <Nav path={path === '/directory/new' ? '/data' : path} />}
      <main className={`shell ${d ? 'single' : ''}`}>
        <StatusLine />
        {single ? <Single {...d} /> : <Gate>{d && <Link href="/" className="btn btn-glass" style={{ marginBottom: 20 }}>Back to {d.title}</Link>}<View href={href} /></Gate>}
      </main>
      <footer className="footer">Confidential · Internal to PhoenixDX® · CliftonStrengths® is a trademark of Gallup, Inc.</footer>
      <Toast />
    </>
  );
}

createRoot(document.getElementById('root')!).render(
  <MotionConfig reducedMotion="user">
    <RouterProvider>
      <HubProvider>
        <BoardProvider>
          <App />
        </BoardProvider>
      </HubProvider>
    </RouterProvider>
  </MotionConfig>,
);
