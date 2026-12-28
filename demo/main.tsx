import { useEffect, useMemo, useRef, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { AnimatePresence, MotionConfig, motion } from 'motion/react';
import { ChevronDown, ListChecks, LogOut, Repeat, RotateCcw } from 'lucide-react';
import '../app/globals.css';
import './demo.css';
import Link from './shims/next-link';
import { navigate, useRoute } from './shims/router';
import { ADMIN, nameOf, resetDemo, signInAs, useStore, VISITOR } from './store';
import { sampleFolder, sampleOrgFile } from './samples';
import AdminView from '../app/(app)/admin/AdminView';
import { sampleReport } from './sample-report';
import Nav from '../components/Nav';
import Magnetic from '../components/Magnetic';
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
  const { people, who, admins } = useStore();
  const email = who!;
  const mine = people.find((p) => p.email === email) ?? null;
  const isAdmin = admins.includes(email);
  const { pathname, searchParams: q } = new URL(route.path, 'http://demo');
  const hub = useMemo(() => {
    const p = new URL(route.path, 'http://demo').searchParams;
    return { view: p.get('view') ?? undefined, theme: p.get('theme') ?? undefined, domain: p.get('domain') ?? undefined };
  }, [route]);
  const myId = mine?.id ?? null;
  const m = pathname.match(/^\/people\/(\d+)(\/edit)?$/);
  if (m) {
    const p = people.find((x) => x.id === Number(m[1]));
    if (!p) return <DirectoryView people={people} myId={myId} isAdmin={isAdmin} />;
    const canEdit = p.id === myId || isAdmin;
    if (m[2] && canEdit) return <EditProfile key={p.id} person={p} people={people} mine={p.id === myId} isAdmin={isAdmin} sampleReport={email === VISITOR.email ? sampleReport : undefined} />;
    return <PersonView key={p.id} p={p} people={people} canEdit={canEdit} mine={p.id === myId} history={canEdit ? p.history : []} />;
  }
  switch (pathname) {
    case '/directory':
      return <DirectoryView people={people} myId={myId} isAdmin={isAdmin} />;
    case '/directory/new':
      if (isAdmin && (q.get('for') || mine)) return <NewProfile key="other" people={people} user={{ name: nameOf(email), email }} onBehalf />;
      return mine ? <EditProfile person={mine} people={people} mine isAdmin={isAdmin} /> : <NewProfile people={people} user={{ name: nameOf(email), email }} sampleReport={sampleReport} />;
    case '/admin':
      if (isAdmin)
        return (
          <AdminView
            people={people}
            admins={admins.map((e) => ({ email: e, name: people.find((p) => p.email === e)?.name ?? '', fixed: e === ADMIN.email }))}
            me={email}
            sampleFolder={sampleFolder}
            sampleOrg={sampleOrgFile}
            after={
              <button className="btn btn-glass" onClick={() => switchTo(VISITOR.email)}>
                Preview as Alex
              </button>
            }
          />
        );
      return <HomeView userName={nameOf(email)} email={email} people={people} myId={myId} />;
    case '/hub':
      return <HubView people={people} initial={hub} />;
    case '/match': {
      const start = Number(q.get('for')) || myId;
      return <MatchView key={start} people={people} myId={myId} startId={start} />;
    }
    case '/constellation':
      return <Constellation people={people} myId={myId} />;
    default:
      return <HomeView userName={nameOf(email)} email={email} people={people} myId={myId} />;
  }
}

function switchTo(email: string) {
  signInAs(email);
  navigate('/');
}

const ADMIN_STOPS = [
  ['/admin', 'Add a folder, or make someone an admin'],
  ['/hub?view=org', 'See the org chart'],
];
const OWN_STOPS = [['/directory/new', 'Add results from a report']];
const STOPS = [
  ['/directory', 'Browse the directory'],
  ['/hub?view=teams', 'Compare two teams'],
  ['/match', 'Find a closest match'],
  ['/constellation', 'Explore the constellation'],
];

function DemoGuide() {
  const { who, admins } = useStore();
  const isAdmin = admins.includes(who!);
  const other = who === ADMIN.email ? VISITOR : ADMIN;
  const [open, setOpen] = useState(false);
  const box = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!open) return;
    const away = (e: PointerEvent) => !box.current?.contains(e.target as Node) && setOpen(false);
    const esc = (e: KeyboardEvent) => e.key === 'Escape' && setOpen(false);
    document.addEventListener('pointerdown', away);
    document.addEventListener('keydown', esc);
    return () => {
      document.removeEventListener('pointerdown', away);
      document.removeEventListener('keydown', esc);
    };
  }, [open]);
  return (
    <div className="guide" ref={box}>
      <AnimatePresence>
        {open && (
          <motion.div className="guide-panel" initial={{ opacity: 0, y: -10, scale: 0.96 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0, y: -8, scale: 0.97 }}>
            <p>
              You’re <strong>{nameOf(who!)}</strong>, {isAdmin ? 'an admin' : 'who can edit only their own card'}. Everyone here is made up, and anything you add stays in this browser.
            </p>
            <ol>
              {[...(isAdmin ? ADMIN_STOPS : OWN_STOPS), ...STOPS].map(([href, label]) => (
                <li key={href}>
                  <Link href={href} onClick={() => setOpen(false)}>
                    {label}
                  </Link>
                </li>
              ))}
            </ol>
            <button
              className="btn btn-navy"
              onClick={() => {
                switchTo(other.email);
                setOpen(false);
              }}
            >
              <Repeat size={18} aria-hidden /> {other === ADMIN ? 'Back to Sam, the admin' : 'Preview as Alex'}
            </button>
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
            <button
              className="btn btn-glass guide-signout"
              onClick={() => {
                fetch('/api/auth/logout', { method: 'POST' });
                navigate('/login');
              }}
            >
              <LogOut size={18} aria-hidden /> Sign out
            </button>
          </motion.div>
        )}
      </AnimatePresence>
      <button className="guide-btn" aria-label="Demo guide" aria-expanded={open} onClick={() => setOpen(!open)}>
        {open ? <ChevronDown size={20} aria-hidden /> : <ListChecks size={20} aria-hidden />} <span>Guide</span>
      </button>
    </div>
  );
}

function App() {
  const route = useRoute();
  const { who, admins } = useStore();
  const signedIn = !!who;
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
        <Magnetic />
        <main style={{ position: 'relative', zIndex: 1, minHeight: '100vh', display: 'grid', gridTemplateColumns: 'minmax(0, 1fr)', placeItems: 'center', padding: '40px 20px' }}>
          <LoginForm next="/" domains={['example.com']} demo={ADMIN} />
        </main>
      </>
    );
  return (
    <>
      <LiquidBackground />
      <Magnetic />
      <Nav userName={nameOf(who!)} isAdmin={admins.includes(who!)} extra={<DemoGuide />} />
      <main className="shell">
        {who !== ADMIN.email && (
          <div className="preview" role="status">
            <span>
              Previewing as <strong>{nameOf(who!)}</strong>, {admins.includes(who!) ? 'who is now an admin' : 'who isn’t an admin'}
            </span>
            <button className="btn btn-navy" onClick={() => switchTo(ADMIN.email)}>
              Back to Sam
            </button>
          </div>
        )}
        <motion.div key={route.path.split('?')[0]} initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 0.4 }}>
          <Screen route={route} />
        </motion.div>
      </main>
      <footer className="footer">Demo with made-up people and results. CliftonStrengths® is a trademark of Gallup, Inc.</footer>
    </>
  );
}

createRoot(document.getElementById('root')!).render(
  <MotionConfig reducedMotion="user">
    <App />
  </MotionConfig>,
);
