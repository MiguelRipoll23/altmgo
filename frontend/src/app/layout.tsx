import type { Metadata, Viewport } from 'next';
import { Orbitron, Share_Tech_Mono, Titillium_Web } from 'next/font/google';
import type { ReactNode } from 'react';
import '../index.css';

/** The wide stencil the game sets its screen titles in. */
const display = Orbitron({ subsets: ['latin'], weight: ['500', '700', '800'], variable: '--font-orbitron' });

/** The monospaced teal labels over every figure. */
const label = Share_Tech_Mono({ subsets: ['latin'], weight: '400', variable: '--font-share-tech-mono' });

/** The clean sans the menus and descriptions are read in. */
const body = Titillium_Web({
  subsets: ['latin'],
  weight: ['400', '600', '700'],
  variable: '--font-titillium',
});

export const metadata: Metadata = {
  title: { default: 'AltMGO', template: '%s · AltMGO' },
  description: 'An alternative server for playing Metal Gear Online 2.',
};

export const viewport: Viewport = {
  themeColor: '#080b0c',
  colorScheme: 'dark',
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en" className={`${display.variable} ${label.variable} ${body.variable}`}>
      <body>{children}</body>
    </html>
  );
}
