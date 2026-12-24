import type { ReactNode } from 'react';
import { DashboardLayout } from '@/components/DashboardLayout';

/** The frame of every signed-in page; the account name is read by the frame in the browser. */
export default function Layout({ children }: { children: ReactNode }) {
  return <DashboardLayout>{children}</DashboardLayout>;
}
