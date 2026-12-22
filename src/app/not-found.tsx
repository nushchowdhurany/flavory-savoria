import Link from 'next/link';
import { ArrowLeft, UtensilsCrossed } from 'lucide-react';

export default function NotFound() {
  return (
    <div className="pt-32 pb-24 bg-[#11100F] min-h-screen flex items-center justify-center px-4">
      <div className="max-w-md w-full bg-[#1B1715] border border-[#C69A55]/25 rounded-xl p-8 text-center space-y-5">
        <div className="w-14 h-14 rounded-full bg-[#211C19] border border-[#C69A55]/30 flex items-center justify-center mx-auto">
          <UtensilsCrossed className="w-6 h-6 text-[#C69A55]" />
        </div>
        <h1 className="font-display text-3xl font-bold text-[#FFFFFF]">Page Not Found</h1>
        <p className="text-sm text-[#B9ADA1] leading-relaxed">
          The page you are looking for is unavailable or has moved to a new table.
        </p>
        <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
          <Link
            href="/"
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-md bg-[#C69A55] hover:bg-[#E6BE7A] text-[#11100F] text-xs font-bold uppercase tracking-wider transition-colors"
          >
            <ArrowLeft className="w-4 h-4" />
            Return Home
          </Link>
          <Link
            href="/menu"
            className="px-5 py-2.5 rounded-md border border-[#C69A55]/40 text-[#F6EFE5] hover:border-[#C69A55] text-xs font-semibold uppercase tracking-wider transition-colors"
          >
            Explore Menu
          </Link>
        </div>
      </div>
    </div>
  );
}
