import type { Metadata } from 'next';
import AdminShell from '@/components/admin/admin-shell';

// The back office must never appear in search results.
export const metadata: Metadata = {
  title: 'Admin',
  robots: { index: false, follow: false },
};

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  return <AdminShell>{children}</AdminShell>;
}
