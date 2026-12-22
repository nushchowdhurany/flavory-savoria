import type { Metadata } from 'next';
import { CartPage } from '@/src/views/CartPage';

export const metadata: Metadata = {
  title: 'Shopping Cart — Flavory Savoria',
};

export default function Page() {
  return <CartPage />;
}
