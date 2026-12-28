import { ExternalLink } from 'lucide-react';
import { ASSESSMENT_URL } from '@/lib/cards';
import GlassCard from './GlassCard';

export function AssessmentLink({ className = 'btn btn-navy', children = 'Open the Gallup assessment' }: { className?: string; children?: React.ReactNode }) {
  return (
    <a href={ASSESSMENT_URL} target="_blank" rel="noopener noreferrer" className={className}>
      {children} <ExternalLink size={18} aria-hidden />
    </a>
  );
}

/** For anyone who hasn't taken CliftonStrengths yet, or is due to take it again. */
export default function GetStarted() {
  return (
    <GlassCard className="pad">
      <div className="spread">
        <div className="stack" style={{ gap: 8, flex: '1 1 380px' }}>
          <h2>Haven’t taken it yet?</h2>
          <p>Take the CliftonStrengths assessment on Gallup’s website, download your report as a PDF, then add it below. You’ll need an access code, which HR can give you.</p>
        </div>
        <AssessmentLink />
      </div>
    </GlassCard>
  );
}
