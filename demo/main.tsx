import { useEffect, useMemo, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { AnimatePresence, MotionConfig, motion } from 'motion/react';
import { ChevronDown, ListChecks, RotateCcw } from 'lucide-react';
import '../app/globals.css';
import './demo.css';
import Link from './shims/next-link';
import { navigate, useRoute } from './shims/router';
import { resetDemo, useStore, VISITOR } from './store';
import { sampleReport } from './sample-report';
import Nav from '../components/Nav';
import LiquidBackground from '../components/LiquidBackground';
import LoginForm from '../app/login/LoginForm';
import FloatingOrbs from '../app/login/FloatingOrbs';
import HomeView from '../app/(app)/HomeView';
import DirectoryView from '../app/(app)/directory/DirectoryView';
import HubView from '../app/(app)/hub/HubView';
import MatchView from '../app/(app)/match/MatchView';
import Constellation from '../app/(app)/constellation/Constellation';
import PersonView from '../app/(app)/people/[id]/PersonView';
import { EditProfile, NewProfile } from '../components/ProfilePages';

function Screen({ route }: { route: { path: string } }) {
  const { people, mine } = useStore();
  const { pathname, searchParams: q } = new URL(route.path, 'http://demo');
  const hub = useMemo(() => {
    const p = new URL(route.path, 'http://demo').searchParams;
    return { view: p.get('view') ?? undefined, theme: p.get('theme') ?? undefined, domain: p.get('domain') ?? undefined };
  }, [route]);
  const myId = mine?.id ?? null;
  const m = pathname.match(/^\/people\/(\d+)(\/edit)?$/);
  if (m) {
    const p = people.find((x) => x.id === Number(m[1]));
    if (!p) return <DirectoryView people={people} myId={myId} isAdmin={false} />;
    if (m[2] && p.id === myId) return <EditProfile person={p} people={people} mine />;
    return <PersonView key={p.id} p={p} people={people} canEdit={p.id === myId} />;
  }
  switch (pathname) {
    case '/directory':
      return <DirectoryView people={people} myId={myId} isAdmin={false} />;
    case '/directory/new':
      return mine ? <EditProfile person={mine} people={people} mine /> : <NewProfile people={people} user={VISITOR} sampleReport={sampleReport} />;
    case '/hub':
      return <HubView people={people} initial={hub} />;
    case '/match': {
      const start = Number(q.get('for')) || myId;
      return <MatchView key={start} people={people} myId={myId} startId={start} />;
    }
    case '/constellation':
      return <Constellation people={people} myId={myId} />;
    default:
      return <HomeView userName={VISITOR.name} people={people} myId={myId} />;
  }
}

const STOPS = [
  ['/', 'Home'],
  ['/directory/new', 'Add results from a report'],
  ['/directory', 'Browse the directory'],
  ['/hub?view=teams', 'Compare two teams'],
  ['/match', 'Find a closest match'],
  ['/constellation', 'Explore the constellation'],
];

function DemoGuide() {
  const [open, setOpen] = useState(false);
  return (
    <div className="guide">
      <AnimatePresence>
        {open && (
          <motion.div className="guide-panel" initial={{ opacity: 0, y: 14, scale: 0.96 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0, y: 10, scale: 0.97 }}>
            <p>A demo of the website version. The 40 people are made up, and anything you add stays in this browser.</p>
            <ol>
              {STOPS.map(([href, label]) => (
                <li key={href}>
                  <Link href={href} onClick={() => setOpen(false)}>
                    {label}
                  </Link>
                </li>
              ))}
            </ol>
            <button
              className="btn btn-glass"
              onClick={() => {
                resetDemo();
                setOpen(false);
                navigate('/login');
              }}
            >
              <RotateCcw size={18} aria-hidden /> Start the demo again
            </button>
          </motion.div>
        )}
      </AnimatePresence>
      <button className="guide-btn" aria-expanded={open} onClick={() => setOpen(!open)}>
        {open ? <ChevronDown size={20} aria-hidden /> : <ListChecks size={20} aria-hidden />} Guide
      </button>
    </div>
  );
}

function App() {
  const route = useRoute();
  const { signedIn } = useStore();
  useEffect(() => {
    if (signedIn && route.path === '/login') navigate('/');
  }, [signedIn, route]);

  const dark = !signedIn || route.path === '/login';
  useEffect(() => {
    document.body.style.background = dark ? '#051327' : '';
  }, [dark]);

  if (dark)
    return (
      <>
        <LiquidBackground tone="dark" />
        <FloatingOrbs />
        <main style={{ position: 'relative', zIndex: 1, minHeight: '100vh', display: 'grid', gridTemplateColumns: 'minmax(0, 1fr)', placeItems: 'center', padding: '40px 20px' }}>
          <LoginForm next="/" domains={['example.com']} demo={VISITOR} />
        </main>
      </>
    );
  return (
    <>
      <LiquidBackground />
      <Nav userName={VISITOR.name} />
      <main className="shell">
        <motion.div key={route.path.split('?')[0]} initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 0.4 }}>
          <Screen route={route} />
        </motion.div>
      </main>
      <footer className="footer">Demo with made-up people and results. CliftonStrengths® is a trademark of Gallup, Inc.</footer>
      <DemoGuide />
    </>
  );
}

createRoot(document.getElementById('root')!).render(
  <MotionConfig reducedMotion="user">
    <App />
  </MotionConfig>,
);
