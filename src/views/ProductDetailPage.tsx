'use client';

import React, { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { useParams, useRouter } from 'next/navigation';
import {
  AlertCircle,
  ArrowLeft,
  Check,
  Clock,
  Heart,
  Minus,
  Plus,
  ShoppingBag,
  Star,
  Zap,
} from 'lucide-react';
import { DishImage } from '../components/DishImage';
import { ProductCard } from '../components/ProductCard';
import { useAuth } from '../context/AuthContext';
import { useCart } from '../context/CartContext';
import { useStore } from '../context/StoreContext';
import { useToast } from '../context/ToastContext';
import { fetchProductReviews, submitProductReview } from '../services/firestoreService';
import type { ProductReview, ProductVariation, SelectedCustomization } from '../types/restaurant';

export function ProductDetailPage() {
  const params = useParams<{ slug: string }>();
  const slug = Array.isArray(params?.slug) ? params.slug[0] : params?.slug;
  const router = useRouter();
  const { products } = useStore();
  const { addToCart, setDrawerOpen } = useCart();
  const { user, profile, wishlist, toggleWishlist, signInWithGoogle } = useAuth();
  const { showToast } = useToast();

  const product = useMemo(
    () => products.find((p) => p.slug === slug || p.id === slug),
    [products, slug]
  );

  const [activeImage, setActiveImage] = useState<string>('');
  const [selectedVariation, setSelectedVariation] = useState<ProductVariation | null>(null);
  const [selectedCustomizations, setSelectedCustomizations] = useState<SelectedCustomization[]>([]);
  const [specialInstructions, setSpecialInstructions] = useState('');
  const [quantity, setQuantity] = useState(1);

  const [reviews, setReviews] = useState<ProductReview[]>([]);
  const [reviewRating, setReviewRating] = useState(5);
  const [reviewComment, setReviewComment] = useState('');
  const [reviewLoading, setReviewLoading] = useState(false);

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
    if (!product) return;

    const firstVar = product.variations && product.variations.length > 0 ? product.variations[0] : null;
    setSelectedVariation(firstVar);
    setActiveImage(firstVar?.image || product.images[0] || '');

    const defaults: SelectedCustomization[] = [];
    product.customizationGroups?.forEach((group) => {
      if (group.type === 'single' && group.required && group.options.length > 0) {
        defaults.push({
          groupId: group.id,
          groupTitle: group.title,
          optionId: group.options[0].id,
          label: group.options[0].label,
          additionalPrice: group.options[0].additionalPrice,
        });
      }
    });
    setSelectedCustomizations(defaults);
    setSpecialInstructions('');
    setQuantity(1);

    fetchProductReviews(product.id)
      .then(setReviews)
      .catch(() => setReviews([]));
  }, [product]);

  if (!product) {
    return (
      <div className="pt-32 pb-20 max-w-4xl mx-auto px-4 text-center min-h-screen">
        <h1 className="font-display text-3xl font-bold text-[#F6EFE5] mb-3">Dish Not Found</h1>
        <p className="text-[#B9ADA1] mb-6">This item may have been rotated off tonight&apos;s seasonal menu.</p>
        <Link
          href="/menu"
          className="inline-flex items-center gap-2 px-6 py-3 rounded-md bg-[#C69A55] text-[#11100F] text-xs font-bold uppercase tracking-wider"
        >
          <ArrowLeft className="w-4 h-4" /> Return to Menu
        </Link>
      </div>
    );
  }

  const galleryImages = Array.from(
    new Set([
      ...product.images,
      ...(product.variations?.map((v) => v.image).filter((x): x is string => Boolean(x)) || []),
    ])
  );

  const handleSelectVariation = (variation: ProductVariation) => {
    setSelectedVariation(variation);
    if (variation.image) {
      setActiveImage(variation.image);
    }
  };

  const handleToggleOption = (
    groupId: string,
    groupTitle: string,
    type: 'single' | 'multiple',
    option: { id: string; label: string; additionalPrice: number }
  ) => {
    setSelectedCustomizations((prev) => {
      if (type === 'single') {
        return [
          ...prev.filter((c) => c.groupId !== groupId),
          { groupId, groupTitle, optionId: option.id, label: option.label, additionalPrice: option.additionalPrice },
        ];
      }
      const exists = prev.some((c) => c.groupId === groupId && c.optionId === option.id);
      if (exists) {
        return prev.filter((c) => !(c.groupId === groupId && c.optionId === option.id));
      }
      return [
        ...prev,
        { groupId, groupTitle, optionId: option.id, label: option.label, additionalPrice: option.additionalPrice },
      ];
    });
  };

  const basePrice =
    product.discountPrice !== null && product.discountPrice !== undefined && product.discountPrice > 0
      ? product.discountPrice
      : product.price;
  const variationPrice = selectedVariation?.additionalPrice ?? 0;
  const customPrice = selectedCustomizations.reduce((sum, c) => sum + c.additionalPrice, 0);
  const unitPrice = Math.max(0, basePrice + variationPrice + customPrice);
  const isSaved = wishlist.includes(product.id);

  const handleAddToCart = (buyNow = false) => {
    addToCart({
      product,
      quantity,
      variation: selectedVariation,
      customizations: selectedCustomizations,
      specialInstructions,
    });
    if (buyNow) {
      router.push('/checkout');
    } else {
      showToast('Added to Cart', `${quantity} × ${product.name} added.`);
      setDrawerOpen(true);
    }
  };

  const handleReviewSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) {
      await signInWithGoogle();
      return;
    }
    if (!reviewComment.trim()) return;
    setReviewLoading(true);
    try {
      const created = await submitProductReview(product.id, {
        userId: user.uid,
        authorName: profile?.name || user.displayName || 'Verified Diner',
        rating: reviewRating,
        comment: reviewComment,
      });
      setReviews((prev) => [created, ...prev]);
      setReviewComment('');
      showToast('Review Published', 'Thank you for sharing your dining impression.');
    } catch {
      showToast('Review Error', 'Unable to save your review right now.', 'error');
    } finally {
      setReviewLoading(false);
    }
  };

  const related = products.filter((p) => p.categoryId === product.categoryId && p.id !== product.id).slice(0, 3);

  return (
    <div className="pt-28 pb-20 bg-[#11100F] min-h-screen">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="mb-6">
          <Link
            href="/menu"
            className="inline-flex items-center gap-2 text-xs uppercase tracking-[0.14em] text-[#B9ADA1] hover:text-[#C69A55] transition-colors"
          >
            <ArrowLeft className="w-4 h-4" />
            Back to Menu
          </Link>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-start">
          {/* Left: Product Image Gallery */}
          <div className="lg:col-span-6 lg:sticky lg:top-28 space-y-4">
            <div className="aspect-[4/3] rounded-xl overflow-hidden bg-[#1B1715] border border-[#C69A55]/25 shadow-2xl">
              <DishImage
                src={activeImage || product.images[0]}
                alt={selectedVariation ? `${product.name} - ${selectedVariation.name}` : product.name}
                eager
                className="w-full h-full object-cover transition-all duration-300"
              />
            </div>

            {galleryImages.length > 1 && (
              <div className="grid grid-cols-4 gap-3">
                {galleryImages.map((img, i) => (
                  <button
                    key={img}
                    type="button"
                    onClick={() => setActiveImage(img)}
                    className={`aspect-[4/3] rounded-lg overflow-hidden border transition-all ${
                      activeImage === img
                        ? 'border-[#C69A55] ring-1 ring-[#C69A55]'
                        : 'border-white/10 opacity-70 hover:opacity-100'
                    }`}
                    aria-label={`View gallery image ${i + 1}`}
                  >
                    <DishImage src={img} alt={`${product.name} view ${i + 1}`} className="w-full h-full object-cover" />
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Right: Contiguous Purchase & Customization Module */}
          <div className="lg:col-span-6 bg-[#1B1715] border border-[#C69A55]/20 rounded-xl p-6 sm:p-8 space-y-6">
            <div>
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[#B9ADA1] mb-2">
                <span className="uppercase tracking-[0.16em] text-[#C69A55] font-semibold">
                  {product.categoryName}
                  {selectedVariation ? ` · SKU ${selectedVariation.sku}` : ''}
                </span>
                <span className="inline-flex items-center gap-1.5 text-[#E6BE7A] tabular-nums">
                  <Star className="w-4 h-4 fill-[#C69A55] text-[#C69A55]" />
                  {(product.rating ?? 4.8).toFixed(1)} ({(product.reviewCount ?? 0) + reviews.length} reviews)
                </span>
              </div>

              <div className="flex items-start justify-between gap-4">
                <h1 className="font-display text-3xl sm:text-4xl font-bold text-[#FFFFFF]">{product.name}</h1>
                <button
                  type="button"
                  onClick={() => toggleWishlist(product.id)}
                  className={`p-2.5 rounded-full border transition-colors shrink-0 ${
                    isSaved
                      ? 'border-[#C69A55] bg-[#C69A55]/15 text-[#C69A55]'
                      : 'border-white/15 text-[#B9ADA1] hover:text-[#C69A55]'
                  }`}
                  aria-label="Toggle wishlist"
                >
                  <Heart className={`w-5 h-5 ${isSaved ? 'fill-[#C69A55]' : ''}`} />
                </button>
              </div>

              <div className="mt-3 flex items-baseline gap-3 tabular-nums">
                <span className="text-2xl font-bold text-[#E6BE7A]">${unitPrice.toFixed(2)}</span>
                {product.discountPrice && product.discountPrice < product.price && (
                  <span className="text-sm text-[#B9ADA1] line-through">${product.price.toFixed(2)}</span>
                )}
                <span className="text-xs text-[#B9ADA1] ml-auto inline-flex items-center gap-1.5">
                  <Clock className="w-3.5 h-3.5 text-[#C69A55]" />
                  Prep ~{product.preparationTime ?? 15} min ·{' '}
                  {product.available ? (
                    <span className="text-emerald-400">Available</span>
                  ) : (
                    <span className="text-red-400">Unavailable</span>
                  )}
                </span>
              </div>
            </div>

            <p className="text-sm sm:text-base text-[#B9ADA1] leading-relaxed">{product.description}</p>

            {/* Product Variations (updates image + price + SKU) */}
            {product.variations && product.variations.length > 0 && (
              <div className="pt-4 border-t border-white/10">
                <h2 className="text-xs font-semibold uppercase tracking-[0.14em] text-[#F6EFE5] mb-3">
                  Select Variation
                </h2>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  {product.variations.map((v) => {
                    const active = selectedVariation?.id === v.id;
                    return (
                      <button
                        key={v.id}
                        type="button"
                        disabled={!v.available}
                        onClick={() => handleSelectVariation(v)}
                        className={`text-left px-4 py-3 rounded-lg border transition-all flex items-center justify-between gap-2 ${
                          active
                            ? 'border-[#C69A55] bg-[#C69A55]/15 text-[#F6EFE5]'
                            : 'border-white/10 bg-[#211C19] text-[#B9ADA1] hover:border-[#C69A55]/45'
                        } disabled:opacity-40`}
                      >
                        <div>
                          <p className="text-sm font-medium text-[#F6EFE5]">{v.name}</p>
                          <p className="text-[11px] text-[#B9ADA1] tabular-nums">
                            {v.additionalPrice === 0
                              ? 'Base Option'
                              : `${v.additionalPrice > 0 ? '+' : ''}$${v.additionalPrice.toFixed(2)}`}
                          </p>
                        </div>
                        {active && <Check className="w-4 h-4 text-[#C69A55] shrink-0" />}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Food Customization Groups */}
            {product.customizationGroups?.map((group) => (
              <div key={group.id} className="pt-4 border-t border-white/10">
                <div className="flex items-center justify-between mb-3">
                  <h2 className="text-xs font-semibold uppercase tracking-[0.14em] text-[#F6EFE5]">{group.title}</h2>
                  <span className="text-[11px] text-[#B9ADA1]">
                    {group.type === 'single' ? 'Select One' : 'Optional Add-ons'}
                  </span>
                </div>
                <div className="flex flex-wrap gap-2">
                  {group.options.map((opt) => {
                    const active = selectedCustomizations.some(
                      (c) => c.groupId === group.id && c.optionId === opt.id
                    );
                    return (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => handleToggleOption(group.id, group.title, group.type, opt)}
                        className={`px-3.5 py-2 rounded-md text-xs border transition-colors ${
                          active
                            ? 'border-[#C69A55] bg-[#C69A55] text-[#11100F] font-semibold'
                            : 'border-white/15 bg-[#211C19] text-[#F6EFE5]/85 hover:border-[#C69A55]/50'
                        }`}
                      >
                        {opt.label}
                        {opt.additionalPrice !== 0 &&
                          ` (${opt.additionalPrice > 0 ? '+' : ''}$${opt.additionalPrice.toFixed(2)})`}
                      </button>
                    );
                  })}
                </div>
              </div>
            ))}

            {/* Special Preparation Instructions */}
            <div className="pt-4 border-t border-white/10">
              <label className="block text-xs font-semibold uppercase tracking-[0.14em] text-[#F6EFE5] mb-2">
                Special Preparation Instructions
              </label>
              <textarea
                rows={2}
                value={specialInstructions}
                onChange={(e) => setSpecialInstructions(e.target.value)}
                placeholder="Allergies, dressing on the side, extra char..."
                className="w-full bg-[#11100F] border border-white/15 rounded-md px-3.5 py-2.5 text-sm text-[#F6EFE5] placeholder-[#B9ADA1]/55 focus:outline-none focus:border-[#C69A55]"
              />
            </div>

            {/* Quantity & CTA Buttons */}
            <div className="pt-4 border-t border-white/10 space-y-3">
              <div className="flex items-center justify-between">
                <div className="inline-flex items-center border border-[#C69A55]/35 rounded-md bg-[#11100F]">
                  <button
                    type="button"
                    onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                    className="p-3 text-[#B9ADA1] hover:text-[#F6EFE5]"
                    aria-label="Decrease quantity"
                  >
                    <Minus className="w-4 h-4" />
                  </button>
                  <span className="px-4 text-sm font-semibold tabular-nums">{quantity}</span>
                  <button
                    type="button"
                    onClick={() => setQuantity((q) => q + 1)}
                    className="p-3 text-[#B9ADA1] hover:text-[#F6EFE5]"
                    aria-label="Increase quantity"
                  >
                    <Plus className="w-4 h-4" />
                  </button>
                </div>

                <div className="text-right tabular-nums">
                  <p className="text-xs text-[#B9ADA1]">Line Total</p>
                  <p className="text-xl font-bold text-[#E6BE7A]">${(unitPrice * quantity).toFixed(2)}</p>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <button
                  type="button"
                  disabled={!product.available}
                  onClick={() => handleAddToCart(false)}
                  className="inline-flex items-center justify-center gap-2 py-3.5 rounded-md bg-[#C69A55] hover:bg-[#E6BE7A] text-[#11100F] text-xs font-bold uppercase tracking-[0.14em] transition-colors disabled:opacity-40"
                >
                  <ShoppingBag className="w-4 h-4" />
                  Add to Cart
                </button>
                <button
                  type="button"
                  disabled={!product.available}
                  onClick={() => handleAddToCart(true)}
                  className="inline-flex items-center justify-center gap-2 py-3.5 rounded-md bg-[#650F26] hover:bg-[#7D1531] border border-[#C69A55]/40 text-[#F6EFE5] text-xs font-bold uppercase tracking-[0.14em] transition-colors disabled:opacity-40"
                >
                  <Zap className="w-4 h-4 text-[#E6BE7A]" />
                  Buy Now
                </button>
              </div>
            </div>

            {/* Ingredients & Allergens */}
            <div className="pt-4 border-t border-white/10 grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
              {product.ingredients && product.ingredients.length > 0 && (
                <div>
                  <p className="uppercase tracking-wider text-[#C69A55] font-semibold mb-1">Key Ingredients</p>
                  <p className="text-[#B9ADA1] leading-relaxed">{product.ingredients.join(' · ')}</p>
                </div>
              )}
              <div>
                <p className="uppercase tracking-wider text-[#C69A55] font-semibold mb-1">Allergen Notice</p>
                <p className="text-[#B9ADA1] inline-flex items-center gap-1.5">
                  <AlertCircle className="w-3.5 h-3.5 text-[#E6BE7A] shrink-0" />
                  {product.allergens && product.allergens.length > 0
                    ? `Contains ${product.allergens.join(', ')}`
                    : 'No major allergens listed'}
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* Customer Reviews Section */}
        <section className="mt-20 pt-12 border-t border-white/10 grid grid-cols-1 lg:grid-cols-12 gap-10">
          <div className="lg:col-span-5">
            <h2 className="font-display text-2xl sm:text-3xl font-bold text-[#FFFFFF] mb-2">Guest Reviews</h2>
            <p className="text-sm text-[#B9ADA1] mb-6">
              Share your experience with {product.name}. Verified reviews help fellow guests dine with confidence.
            </p>

            <form onSubmit={handleReviewSubmit} className="bg-[#1B1715] border border-[#C69A55]/20 rounded-xl p-6 space-y-4">
              <div>
                <label className="block text-xs uppercase tracking-wider text-[#F6EFE5] mb-2">Your Rating</label>
                <div className="flex items-center gap-2">
                  {[1, 2, 3, 4, 5].map((star) => (
                    <button
                      key={star}
                      type="button"
                      onClick={() => setReviewRating(star)}
                      className="p-1"
                      aria-label={`Rate ${star} stars`}
                    >
                      <Star
                        className={`w-5 h-5 ${
                          star <= reviewRating ? 'fill-[#C69A55] text-[#C69A55]' : 'text-[#B9ADA1]/40'
                        }`}
                      />
                    </button>
                  ))}
                </div>
              </div>

              <textarea
                rows={3}
                value={reviewComment}
                onChange={(e) => setReviewComment(e.target.value)}
                placeholder={user ? 'Write your culinary review...' : 'Sign in with Google to leave a verified review'}
                className="w-full bg-[#11100F] border border-white/15 rounded-md px-3.5 py-2.5 text-sm text-[#F6EFE5] placeholder-[#B9ADA1]/55 focus:outline-none focus:border-[#C69A55]"
              />

              <button
                type="submit"
                disabled={reviewLoading}
                className="px-6 py-2.5 rounded-md bg-[#C69A55] hover:bg-[#E6BE7A] text-[#11100F] text-xs font-bold uppercase tracking-wider transition-colors"
              >
                {user ? (reviewLoading ? 'Submitting...' : 'Post Review') : 'Sign In to Review'}
              </button>
            </form>
          </div>

          <div className="lg:col-span-7 space-y-4">
            {reviews.length === 0 ? (
              <div className="bg-[#1B1715] border border-white/10 rounded-xl p-8 text-center text-sm text-[#B9ADA1]">
                Be the first diner to write a verified review for {product.name}.
              </div>
            ) : (
              reviews.map((rev) => (
                <div key={rev.id} className="bg-[#1B1715] border border-white/10 rounded-xl p-5">
                  <div className="flex items-center justify-between mb-2">
                    <span className="font-semibold text-sm text-[#F6EFE5]">{rev.authorName}</span>
                    <div className="flex items-center gap-0.5">
                      {Array.from({ length: rev.rating }).map((_, idx) => (
                        <Star key={idx} className="w-3.5 h-3.5 fill-[#C69A55] text-[#C69A55]" />
                      ))}
                    </div>
                  </div>
                  <p className="text-sm text-[#B9ADA1] leading-relaxed">{rev.comment}</p>
                </div>
              ))
            )}
          </div>
        </section>

        {/* Related Dishes */}
        {related.length > 0 && (
          <section className="mt-20">
            <h2 className="font-display text-2xl sm:text-3xl font-bold text-[#FFFFFF] mb-8">More From {product.categoryName}</h2>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {related.map((item) => (
                <ProductCard key={item.id} product={item} />
              ))}
            </div>
          </section>
        )}
      </div>
    </div>
  );
}
