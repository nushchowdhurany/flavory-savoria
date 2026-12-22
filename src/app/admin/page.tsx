import type { Metadata } from 'next';
import { AdminDashboardPage } from '@/src/views/AdminDashboardPage';

export const metadata: Metadata = {
  title: 'Admin Console — Flavory Savoria',
};

export default function Page() {
  return <AdminDashboardPage />;
}
