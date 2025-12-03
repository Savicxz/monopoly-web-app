import type { Metadata } from 'next';
import './globals.css';

export const metadata: Metadata = {
  title: 'HybridMonopoly Web',
  description: 'Online, turn-based Monopoly-inspired game',
};

export default function RootLayout(props: { children: React.ReactNode }) {
  const { children } = props;
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
