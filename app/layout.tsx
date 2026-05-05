import type { Metadata } from 'next';
import './globals.css';

export const metadata: Metadata = {
  title: 'Second Pair — a design crit, on demand',
  description:
    'Drop a screenshot. Get a critique the way a senior designer would in a 1:1.',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body className="min-h-screen">{children}</body>
    </html>
  );
}
