import type { Metadata } from 'next';
import { CheckoutPage } from '@/src/views/CheckoutPage';

export const metadata: Metadata = {
  title: 'Checkout — Flavory Savoria',
};

export default function Page() {
  return <CheckoutPage />;
}
