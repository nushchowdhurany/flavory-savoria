import { Suspense } from 'react';
import type { Metadata } from 'next';
import { MenuPage } from '@/src/views/MenuPage';

export const metadata: Metadata = {
  title: 'Our Menu — Flavory Savoria',
  description: 'Explore steaks, artisanal pasta, wood-fired pizza, seafood, salads, desserts, and signature elixirs.',
};

export default function Page() {
  return (
    <Suspense fallback={<div className="min-h-screen bg-[#11100F] pt-32 text-center text-[#B9ADA1]">Loading menu...</div>}>
      <MenuPage />
    </Suspense>
  );
}
