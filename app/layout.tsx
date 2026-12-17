import type { Metadata, Viewport } from 'next';
import './globals.css';

export const metadata: Metadata = {
  title: 'PhoenixDX Strengths Hub',
  description: 'See how PhoenixDX’s CliftonStrengths connect across teams.',
  icons: { icon: '/brand/pdx-icon.png' },
  robots: { index: false, follow: false },
};

export const viewport: Viewport = { themeColor: '#051327' };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en-AU">
      <body>{children}</body>
    </html>
  );
}
