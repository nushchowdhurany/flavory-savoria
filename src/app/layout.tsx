import type { Metadata } from 'next';
import { Cormorant_Garamond, DM_Sans, Great_Vibes, JetBrains_Mono, Playfair_Display } from 'next/font/google';
import { AppShell } from '@/src/components/AppShell';
import { Providers } from '@/src/components/Providers';
import './globals.css';

const dmSans = DM_Sans({
  subsets: ['latin'],
  weight: ['400', '500', '600', '700'],
  variable: '--font-dm-sans',
});

const playfairDisplay = Playfair_Display({
  subsets: ['latin'],
  weight: ['400', '600', '700'],
  variable: '--font-playfair',
});

const cormorant = Cormorant_Garamond({
  subsets: ['latin'],
  weight: ['400', '500', '600', '700'],
  variable: '--font-cormorant',
});

const greatVibes = Great_Vibes({
  subsets: ['latin'],
  weight: ['400'],
  variable: '--font-great-vibes',
});

const jetbrainsMono = JetBrains_Mono({
  subsets: ['latin'],
  weight: ['400', '500', '600'],
  variable: '--font-jetbrains-mono',
});

export const metadata: Metadata = {
  title: 'Flavory Savoria — Fine Dining & Culinary Ordering',
  description:
    'Premium restaurant experience featuring artisanal steak, pasta, wood-fired pizza, online ordering, and table reservations.',
  openGraph: {
    title: 'Flavory Savoria — Fine Dining & Culinary Ordering',
    description:
      'Premium restaurant experience featuring artisanal steak, pasta, wood-fired pizza, online ordering, and table reservations.',
    type: 'website',
  },
  twitter: {
    card: 'summary_large_image',
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      className={`dark ${dmSans.variable} ${playfairDisplay.variable} ${cormorant.variable} ${greatVibes.variable} ${jetbrainsMono.variable}`}
    >
      <body className="bg-[#11100F] text-[#F6EFE5] antialiased selection:bg-[#C69A55]/30 selection:text-[#F6EFE5]">
        <Providers>
          <AppShell>{children}</AppShell>
        </Providers>
      </body>
    </html>
  );
}
