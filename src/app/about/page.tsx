import type { Metadata } from 'next';
import { AboutPage } from '@/src/views/AboutPage';

export const metadata: Metadata = {
  title: 'About Us — Flavory Savoria',
  description: 'Discover the heritage, white-oak hearth, and 28-day dry-aging craft behind Flavory Savoria.',
};

export default function Page() {
  return <AboutPage />;
}
