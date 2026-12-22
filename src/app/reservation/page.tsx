import type { Metadata } from 'next';
import { ReservationPage } from '@/src/views/ReservationPage';

export const metadata: Metadata = {
  title: 'Book Your Reservation — Flavory Savoria',
  description: 'Reserve a candlelit dining table at Flavory Savoria with real-time seating availability.',
};

export default function Page() {
  return <ReservationPage />;
}
