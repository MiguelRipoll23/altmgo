import type { NextConfig } from 'next';

/**
 * The site renders on the server and in the browser.
 *
 * `standalone` output is what the container image runs: a server with only the
 * modules it imports, rather than the whole workspace's `node_modules`. The
 * TypeScript check runs through the project's own compiler, which is the native
 * TypeScript 7 rather than the JavaScript API Next.js would load by default.
 */
const nextConfig: NextConfig = {
  output: 'standalone',
  reactStrictMode: true,
  poweredByHeader: false,
  experimental: {
    useTypeScriptCli: true,
  },
  async redirects() {
    return [
      { source: '/dashboard/admin', destination: '/dashboard/admin/global-settings', permanent: false },
      { source: '/dashboard/mail', destination: '/dashboard/mail/inbox', permanent: false },
      { source: '/dashboard/survival/:page(events|teams)/:rest*', destination: '/dashboard/survival', permanent: false },
      { source: '/dashboard/tournament/:event(\\d+)', destination: '/dashboard/tournament', permanent: false },
      { source: '/dashboard/tournament/:event(\\d+)/:area', destination: '/dashboard/tournament/:area', permanent: false },
      { source: '/dashboard/rankings', destination: '/dashboard/rankings/players', permanent: false },
    ];
  },
};

export default nextConfig;
