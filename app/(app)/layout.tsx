import Nav from '@/components/Nav';
import LiquidBackground from '@/components/LiquidBackground';
import { requireUser } from '@/lib/auth';

export const dynamic = 'force-dynamic';

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const user = await requireUser();
  return (
    <>
      <LiquidBackground />
      <Nav userName={user.name} />
      <main className="shell">{children}</main>
      <footer className="footer">Confidential · Internal to PhoenixDX® · CliftonStrengths® is a trademark of Gallup, Inc.</footer>
    </>
  );
}
