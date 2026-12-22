'use client';

import { useState } from 'react';
import { UtensilsCrossed } from 'lucide-react';

interface DishImageProps {
  src?: string;
  alt: string;
  className?: string;
  eager?: boolean;
}

export function normalizeImagePath(src?: string): string | undefined {
  if (!src) return src;
  if (src.startsWith('/src/assets/images/')) {
    return src.replace('/src/assets/images/', '/images/');
  }
  return src;
}

export function DishImage({ src, alt, className = '', eager = false }: DishImageProps) {
  const [failed, setFailed] = useState(false);
  const resolvedSrc = normalizeImagePath(src);

  if (!resolvedSrc || failed) {
    return (
      <div
        className={`flex flex-col items-center justify-center bg-gradient-to-br from-[#211C19] via-[#1B1715] to-[#11100F] text-[#C69A55]/80 p-4 text-center ${className}`}
        role="img"
        aria-label={alt}
      >
        <UtensilsCrossed className="w-8 h-8 mb-2 opacity-70" />
        <span className="text-xs text-[#B9ADA1] line-clamp-2 max-w-[180px]">{alt}</span>
      </div>
    );
  }

  return (
    <img
      src={resolvedSrc}
      alt={alt}
      loading={eager ? 'eager' : 'lazy'}
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
      className={className}
    />
  );
}
