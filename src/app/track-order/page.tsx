import { Suspense } from 'react';
import type { Metadata } from 'next';
import { OrderTrackingPage } from '@/src/views/OrderTrackingPage';

export const metadata: Metadata = {
  title: 'Track Your Order — Flavory Savoria',
};

export default function Page() {
  return (
    <Suspense fallback={<div className="min-h-screen bg-[#11100F] pt-32 text-center text-[#B9ADA1]">Loading tracker...</div>}>
      <OrderTrackingPage />
    </Suspense>
  );
}
