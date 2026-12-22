import { Suspense } from 'react';
import type { Metadata } from 'next';
import { AccountPage } from '@/src/views/AccountPage';

export const metadata: Metadata = {
  title: 'Customer Account — Flavory Savoria',
};

export default function Page() {
  return (
    <Suspense fallback={<div className="min-h-screen bg-[#11100F] pt-32 text-center text-[#B9ADA1]">Loading account...</div>}>
      <AccountPage />
    </Suspense>
  );
}
