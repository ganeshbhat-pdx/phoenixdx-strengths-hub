import { redirect } from 'next/navigation';
import { getCurrentUser, allowedDomains } from '@/lib/auth';
import LiquidBackground from '@/components/LiquidBackground';
import LoginForm from './LoginForm';
import FloatingOrbs from './FloatingOrbs';

export const dynamic = 'force-dynamic';

export default async function LoginPage({ searchParams }: { searchParams: Promise<{ next?: string }> }) {
  if (await getCurrentUser()) redirect('/');
  const { next } = await searchParams;
  const safeNext = next && next.startsWith('/') && !next.startsWith('//') ? next : '/';
  return (
    <>
      <LiquidBackground tone="dark" />
      <FloatingOrbs />
      <main
        style={{
          position: 'relative',
          zIndex: 1,
          minHeight: '100vh',
          display: 'grid',
          placeItems: 'center',
          padding: '40px 20px',
        }}
      >
        <LoginForm next={safeNext} domains={allowedDomains()} />
      </main>
    </>
  );
}
