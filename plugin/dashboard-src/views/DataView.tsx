import { AnimatePresence, motion } from 'motion/react';
import { FileText, FolderOpen, RefreshCw, Table2, Upload } from 'lucide-react';
import GlassCard from '@/components/GlassCard';
import { useAgo, useHub } from '../lib/data';

export default function DataView() {
  const h = useHub();
  const ago = useAgo(h.checkedAt);
  const demo = h.cfg.mode === 'demo';
  const pdfs = h.files.filter((f) => /pdf/i.test(f.mimeType)).length;
  return (
    <div className="stack" style={{ gap: 28 }}>
      <div className="stack" style={{ gap: 8 }}>
        <h1>Where the results come from</h1>
        <p className="lede">
          {demo
            ? 'In the real hub, this is your Strengths folder in Google Drive. Here the folder is simulated, so you can see what happens when a report lands.'
            : 'This page reads the Strengths folder in Google Drive through your own account. It checks again while it’s open.'}
        </p>
      </div>
      <div className="data-grid">
        <GlassCard className="pad stack" style={{ alignContent: 'start' }}>
          <div className="spread">
            <h2 className="row" style={{ gap: 12 }}><FolderOpen size={28} color="#0A8FD8" aria-hidden /> Strengths folder</h2>
            <span className="muted">{pdfs} {pdfs === 1 ? 'report' : 'reports'}</span>
          </div>
          <ul className="files">
            <AnimatePresence initial={false}>
              {h.files.map((f) => (
                <motion.li key={f.id} layout initial={{ opacity: 0, y: -24, backgroundColor: 'rgba(14,159,110,.25)' }} animate={{ opacity: 1, y: 0, backgroundColor: 'rgba(255,255,255,0)' }} transition={{ duration: 0.7, backgroundColor: { duration: 4 } }}>
                  {/pdf/i.test(f.mimeType) ? <FileText size={22} color="#d81f26" aria-hidden /> : <Table2 size={22} color="#0E9F6E" aria-hidden />}
                  {f.viewUrl ? <a href={f.viewUrl} target="_blank" rel="noopener">{f.title}</a> : <span>{f.title}</span>}
                </motion.li>
              ))}
            </AnimatePresence>
          </ul>
        </GlassCard>
        <div className="stack" style={{ alignContent: 'start' }}>
          {demo && (
            <GlassCard className="pad stack">
              <h2>Try it: a new report arrives</h2>
              <p>This puts a made-up report in the simulated folder. The page reads it the way it reads a real one, and the person appears in every view.</p>
              <button className="btn btn-primary btn-lg" onClick={h.dropReport} disabled={h.busy || !h.dropsLeft} style={{ whiteSpace: 'normal' }}>
                <Upload size={22} aria-hidden /> {h.busy ? 'Reading the report' : h.dropsLeft ? 'Drop a report in the folder' : 'All demo reports added'}
              </button>
              {h.dropsLeft < 3 && !h.busy && <button className="btn btn-glass" onClick={h.resetDemo}>Start the demo again</button>}
            </GlassCard>
          )}
          <GlassCard className="pad stack">
            <h2>Up to date</h2>
            <p>Last checked {ago}. {h.people.length} people are showing.</p>
            {!demo && <button className="btn btn-navy" onClick={h.refresh} disabled={h.busy}><RefreshCw size={18} aria-hidden /> {h.busy ? 'Checking Drive' : 'Check Drive now'}</button>}
            {!h.registerFound && h.status === 'ready' && <p className="error">There’s no spreadsheet called “{h.cfg.register}” in the folder, so roles and teams are missing.</p>}
            {h.unread.length > 0 && <p className="small">These files couldn’t be read as CliftonStrengths reports: {h.unread.join(', ')}.</p>}
            {h.skipped.length > 0 && <p className="small">These people in the register need at least five themes: {h.skipped.join(', ')}.</p>}
          </GlassCard>
          {!demo && (
            <GlassCard className="pad stack">
              <h2>Add someone</h2>
              <p>Put their CliftonStrengths PDF in the folder and they appear here. Add a row to “{h.cfg.register}” to give them a role and team, or ask Claude to add it for you.</p>
            </GlassCard>
          )}
          <GlassCard className="pad stack">
            <h2>Who can see results</h2>
            <p>{demo ? 'In the real hub, each' : 'Each'} person reads the folder with their own Google account. If the folder isn’t shared with them, no results load.</p>
          </GlassCard>
        </div>
      </div>
    </div>
  );
}
