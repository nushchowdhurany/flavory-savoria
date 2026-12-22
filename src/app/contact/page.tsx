import type { Metadata } from 'next';
import { ContactPage } from '@/src/views/ContactPage';

export const metadata: Metadata = {
  title: 'Get In Touch — Flavory Savoria',
  description: 'Contact Flavory Savoria for private dining, sommelier pairings, or general hospitality inquiries.',
};

export default function Page() {
  return <ContactPage />;
}
