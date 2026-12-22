'use client';

import Link from 'next/link';
import { motion } from 'motion/react';
import { Eye, Heart, ShoppingBag, Star } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useCart } from '../context/CartContext';
import { useToast } from '../context/ToastContext';
import type { Product } from '../types/restaurant';
import { DishImage } from './DishImage';

interface ProductCardProps {
  product: Product;
  onQuickView?: (product: Product) => void;
}

export function ProductCard({ product, onQuickView }: ProductCardProps) {
  const { wishlist, toggleWishlist } = useAuth();
  const { addToCart, setDrawerOpen } = useCart();
  const { showToast } = useToast();

  const isSaved = wishlist.includes(product.id);
  const displayPrice =
    product.discountPrice !== null && product.discountPrice !== undefined && product.discountPrice > 0
      ? product.discountPrice
      : product.price;

  const badgeLabel = product.chefsSpecial
    ? "Chef's Special"
    : product.bestseller
      ? 'Bestseller'
      : null;

  const handleQuickAdd = () => {
    if (!product.available || (product.stock !== undefined && product.stock <= 0)) return;
    const defaultVar = product.variations && product.variations.length > 0 ? product.variations[0] : null;
    const defaultCustoms =
      product.customizationGroups
        ?.filter((g) => g.required && g.options.length > 0)
        .map((g) => ({
          groupId: g.id,
          groupTitle: g.title,
          optionId: g.options[0].id,
          label: g.options[0].label,
          additionalPrice: g.options[0].additionalPrice,
        })) || [];

    addToCart({
      product,
      quantity: 1,
      variation: defaultVar,
      customizations: defaultCustoms,
    });
    showToast('Added to Bag', `${product.name} added to your order.`);
    setDrawerOpen(true);
  };

  const handleWishlist = async () => {
    await toggleWishlist(product.id);
    showToast(isSaved ? 'Removed from Wishlist' : 'Saved to Wishlist', product.name, 'info');
  };

  return (
    <motion.article
      whileHover={{ y: -3 }}
      transition={{ duration: 0.2 }}
      className="group bg-[#211C19] border border-[#C69A55]/15 hover:border-[#C69A55]/45 rounded-xl overflow-hidden flex flex-col transition-colors shadow-lg"
    >
      <div className="relative aspect-[4/3] overflow-hidden bg-[#1B1715]">
        <Link href={`/menu/${product.slug}`} className="block w-full h-full">
          <DishImage
            src={product.images[0]}
            alt={product.name}
            className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-[#11100F]/80 via-transparent to-transparent" />
        </Link>

        {badgeLabel && (
          <span className="absolute top-3 left-3 bg-[#11100F]/85 backdrop-blur-sm border border-[#C69A55]/40 text-[#E6BE7A] text-[11px] font-medium tracking-wider uppercase px-2.5 py-1 rounded">
            {badgeLabel}
          </span>
        )}

        <div className="absolute top-3 right-3 flex items-center gap-1.5">
          {onQuickView && (
            <button
              type="button"
              onClick={() => onQuickView(product)}
              className="w-8 h-8 rounded-full bg-[#11100F]/80 backdrop-blur-sm text-[#F6EFE5] hover:text-[#C69A55] flex items-center justify-center transition-colors"
              aria-label={`Quick view ${product.name}`}
            >
              <Eye className="w-4 h-4" />
            </button>
          )}
          <motion.button
            type="button"
            whileTap={{ scale: 0.85 }}
            onClick={handleWishlist}
            className={`w-8 h-8 rounded-full bg-[#11100F]/80 backdrop-blur-sm flex items-center justify-center transition-colors ${
              isSaved ? 'text-[#C69A55]' : 'text-[#F6EFE5] hover:text-[#C69A55]'
            }`}
            aria-label={isSaved ? `Remove ${product.name} from wishlist` : `Save ${product.name} to wishlist`}
          >
            <Heart className={`w-4 h-4 ${isSaved ? 'fill-[#C69A55]' : ''}`} />
          </motion.button>
        </div>

        {!product.available && (
          <div className="absolute inset-0 bg-[#11100F]/70 flex items-center justify-center">
            <span className="text-xs uppercase tracking-[0.16em] text-[#F6EFE5] bg-[#650F26] px-3 py-1 rounded">
              Sold Out Tonight
            </span>
          </div>
        )}
      </div>

      <div className="p-5 flex-1 flex flex-col">
        {/* Zero-pill unboxed metadata line */}
        <div className="flex items-center justify-between gap-2 text-xs text-[#B9ADA1] mb-2">
          <span className="uppercase tracking-[0.12em] text-[#C69A55] font-medium truncate">
            {product.categoryName}
            {product.vegetarian ? ' · Vegetarian' : ''}
            {product.spicy ? ' · Spicy' : ''}
          </span>
          <span className="inline-flex items-center gap-1 tabular-nums shrink-0 text-[#E6BE7A]">
            <Star className="w-3.5 h-3.5 fill-[#C69A55] text-[#C69A55]" />
            {(product.rating ?? 4.8).toFixed(1)}
          </span>
        </div>

        <Link href={`/menu/${product.slug}`} className="group/title">
          <h3 className="font-display text-xl font-semibold text-[#F6EFE5] group-hover/title:text-[#C69A55] transition-colors mb-1.5 line-clamp-1">
            {product.name}
          </h3>
        </Link>

        <p className="text-sm text-[#B9ADA1] line-clamp-2 leading-relaxed mb-4 flex-1">
          {product.shortDescription || product.description}
        </p>

        <div className="pt-3 border-t border-white/10 flex items-center justify-between gap-3">
          <div className="flex items-baseline gap-2 tabular-nums">
            <span className="text-lg font-semibold text-[#E6BE7A]">${displayPrice.toFixed(2)}</span>
            {product.discountPrice && product.discountPrice < product.price && (
              <span className="text-xs text-[#B9ADA1]/60 line-through">${product.price.toFixed(2)}</span>
            )}
          </div>

          <button
            type="button"
            disabled={!product.available}
            onClick={handleQuickAdd}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-md bg-[#C69A55] hover:bg-[#E6BE7A] text-[#11100F] text-xs font-semibold uppercase tracking-wider whitespace-nowrap shrink-0 transition-colors disabled:opacity-40 disabled:cursor-not-allowed"
          >
            <ShoppingBag className="w-3.5 h-3.5" />
            Add to Cart
          </button>
        </div>
      </div>
    </motion.article>
  );
}
