import type { Metadata, Viewport } from 'next';
import { Orbitron, Share_Tech_Mono, Titillium_Web } from 'next/font/google';
import type { ReactNode } from 'react';
import { BackendHealthNotice } from '../components/BackendHealthNotice';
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

/*
 * The icons are files in `public/`, named and declared here rather than left to the
 * app-directory conventions, so each one is served at a plain fixed URL. Safari keeps
 * its Favorites and Start Page icons in a per-site cache keyed by URL, and looks for
 * /apple-touch-icon.png at the site root when nothing tells it otherwise, so both the
 * stable paths and that default name are part of the setup.
 */
export const metadata: Metadata = {
  title: { default: 'AltMGO', template: '%s · AltMGO' },
  description: 'An alternative server for playing Metal Gear Online 2.',
  icons: {
    icon: [
      { url: '/favicon.ico', sizes: '16x16 32x32 48x48', type: 'image/x-icon' },
      { url: '/icon.svg', sizes: 'any', type: 'image/svg+xml' },
    ],
    apple: [{ url: '/apple-touch-icon.png', sizes: '180x180', type: 'image/png' }],
  },
};

export const viewport: Viewport = {
  themeColor: '#080b0c',
  colorScheme: 'dark',
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en" className={`${display.variable} ${label.variable} ${body.variable}`}>
      <body>
        <BackendHealthNotice>{children}</BackendHealthNotice>
      </body>
    </html>
  );
}
