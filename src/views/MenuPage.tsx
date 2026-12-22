'use client';

import { useEffect, useMemo, useState } from 'react';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import { Flame, Leaf, Search, SlidersHorizontal, Sparkles, Star, X } from 'lucide-react';
import { DishImage } from '../components/DishImage';
import { ProductCard } from '../components/ProductCard';
import { QuickViewModal } from '../components/QuickViewModal';
import { useStore } from '../context/StoreContext';
import { IMAGES } from '../data/seedData';
import type { Product } from '../types/restaurant';

export function MenuPage() {
  const { categories, products, loading } = useStore();
  const searchParams = useSearchParams();
  const router = useRouter();
  const pathname = usePathname() || '/menu';

  const [selectedCategory, setSelectedCategory] = useState(searchParams.get('category') || 'all');
  const [searchQuery, setSearchQuery] = useState(searchParams.get('q') || '');
  const [dietaryFilter, setDietaryFilter] = useState<'all' | 'veg' | 'non-veg'>('all');
  const [spicyOnly, setSpicyOnly] = useState(false);
  const [specialOnly, setSpecialOnly] = useState(false);
  const [bestsellerOnly, setBestsellerOnly] = useState(false);
  const [maxPrice, setMaxPrice] = useState(100);
  const [sortBy, setSortBy] = useState<'popular' | 'price-asc' | 'price-desc' | 'rating'>('popular');
  const [quickViewProduct, setQuickViewProduct] = useState<Product | null>(null);

  useEffect(() => {
    const catParam = searchParams.get('category');
    const qParam = searchParams.get('q');
    setSelectedCategory(catParam || 'all');
    if (qParam !== null) setSearchQuery(qParam);
  }, [searchParams]);

  const handleCategorySelect = (catId: string) => {
    setSelectedCategory(catId);
    const next = new URLSearchParams(searchParams.toString());
    if (catId === 'all') {
      next.delete('category');
    } else {
      next.set('category', catId);
    }
    const qs = next.toString();
    router.replace(qs ? `${pathname}?${qs}` : pathname, { scroll: false });
  };

  const filteredProducts = useMemo(() => {
    return products
      .filter((p) => {
        if (selectedCategory !== 'all' && p.categoryId !== selectedCategory) return false;
        if (searchQuery.trim()) {
          const q = searchQuery.toLowerCase();
          const match =
            p.name.toLowerCase().includes(q) ||
            p.shortDescription.toLowerCase().includes(q) ||
            p.categoryName.toLowerCase().includes(q);
          if (!match) return false;
        }
        if (dietaryFilter === 'veg' && !p.vegetarian) return false;
        if (dietaryFilter === 'non-veg' && p.vegetarian) return false;
        if (spicyOnly && !p.spicy) return false;
        if (specialOnly && !p.chefsSpecial) return false;
        if (bestsellerOnly && !p.bestseller) return false;
        const effectivePrice = p.discountPrice && p.discountPrice > 0 ? p.discountPrice : p.price;
        if (effectivePrice > maxPrice) return false;
        return true;
      })
      .sort((a, b) => {
        const priceA = a.discountPrice && a.discountPrice > 0 ? a.discountPrice : a.price;
        const priceB = b.discountPrice && b.discountPrice > 0 ? b.discountPrice : b.price;
        if (sortBy === 'price-asc') return priceA - priceB;
        if (sortBy === 'price-desc') return priceB - priceA;
        if (sortBy === 'rating') return (b.rating ?? 0) - (a.rating ?? 0);
        return (b.popularity ?? 0) - (a.popularity ?? 0);
      });
  }, [bestsellerOnly, dietaryFilter, maxPrice, products, searchQuery, selectedCategory, sortBy, specialOnly, spicyOnly]);

  const resetFilters = () => {
    setSelectedCategory('all');
    setSearchQuery('');
    setDietaryFilter('all');
    setSpicyOnly(false);
    setSpecialOnly(false);
    setBestsellerOnly(false);
    setMaxPrice(100);
    setSortBy('popular');
    router.replace(pathname, { scroll: false });
  };

  return (
    <div className="bg-[#11100F] min-h-screen pb-20">
      {/* Menu Hero Banner */}
      <section className="relative min-h-[460px] sm:min-h-[540px] lg:min-h-[640px] flex items-center justify-center overflow-hidden">
        <div className="absolute inset-0">
          <DishImage
            src={IMAGES.menuHero}
            alt="Flavory Savoria signature culinary spread"
            eager
            className="w-full h-full object-cover brightness-110 contrast-[1.03]"
          />
          <div className="absolute inset-0 bg-gradient-to-b from-[#11100F]/45 via-[#11100F]/15 to-[#11100F]/90" />
        </div>
        <h1 className="relative z-10 font-display text-4xl sm:text-6xl lg:text-[64px] font-bold text-[#FFFFFF] tracking-tight text-center px-4 pt-12 drop-shadow-[0_4px_24px_rgba(0,0,0,0.8)]">
          Our Menu
        </h1>
      </section>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-10">

        {/* Horizontal Category Tabs */}
        <div className="flex items-center gap-2 overflow-x-auto pb-3 mb-6 border-b border-white/10">
          <button
            type="button"
            onClick={() => handleCategorySelect('all')}
            className={`px-4 py-2 rounded-md text-xs font-semibold uppercase tracking-wider whitespace-nowrap shrink-0 transition-colors ${
              selectedCategory === 'all'
                ? 'bg-[#C69A55] text-[#11100F]'
                : 'bg-[#1B1715] text-[#B9ADA1] hover:text-[#F6EFE5] border border-white/10'
            }`}
          >
            All Dishes
          </button>
          {categories.map((cat) => (
            <button
              key={cat.id}
              type="button"
              onClick={() => handleCategorySelect(cat.id)}
              className={`px-4 py-2 rounded-md text-xs font-semibold uppercase tracking-wider whitespace-nowrap shrink-0 transition-colors ${
                selectedCategory === cat.id
                  ? 'bg-[#C69A55] text-[#11100F]'
                  : 'bg-[#1B1715] text-[#B9ADA1] hover:text-[#F6EFE5] border border-white/10'
              }`}
            >
              {cat.name}
            </button>
          ))}
        </div>

        {/* Search + Filter Controls Bar */}
        <div className="bg-[#1B1715] border border-[#C69A55]/15 rounded-xl p-4 sm:p-5 mb-8 space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-12 gap-4 items-center">
            <div className="md:col-span-5 relative">
              <Search className="w-4 h-4 text-[#C69A55] absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search dishes, ingredients, or categories..."
                className="w-full bg-[#11100F] border border-white/15 rounded-md pl-10 pr-4 py-2.5 text-sm text-[#F6EFE5] placeholder-[#B9ADA1]/55 focus:outline-none focus:border-[#C69A55]"
              />
            </div>

            <div className="md:col-span-4 flex items-center gap-3">
              <SlidersHorizontal className="w-4 h-4 text-[#C69A55] shrink-0" />
              <label className="text-xs text-[#B9ADA1] whitespace-nowrap">
                Max Price: <strong className="text-[#E6BE7A] tabular-nums">${maxPrice}</strong>
              </label>
              <input
                type="range"
                min={10}
                max={100}
                step={5}
                value={maxPrice}
                onChange={(e) => setMaxPrice(Number(e.target.value))}
                className="w-full accent-[#C69A55]"
              />
            </div>

            <div className="md:col-span-3">
              <select
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value as typeof sortBy)}
                aria-label="Sort menu items"
                className="w-full bg-[#11100F] border border-white/15 rounded-md px-3.5 py-2.5 text-sm text-[#F6EFE5] focus:outline-none focus:border-[#C69A55]"
              >
                <option value="popular">Sort: Most Popular</option>
                <option value="rating">Sort: Highest Rated</option>
                <option value="price-asc">Price: Low to High</option>
                <option value="price-desc">Price: High to Low</option>
              </select>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-white/10">
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => setDietaryFilter(dietaryFilter === 'veg' ? 'all' : 'veg')}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded text-xs font-medium border transition-colors ${
                  dietaryFilter === 'veg'
                    ? 'border-[#C69A55] bg-[#C69A55]/20 text-[#E6BE7A]'
                    : 'border-white/15 text-[#B9ADA1] hover:text-[#F6EFE5]'
                }`}
              >
                <Leaf className="w-3.5 h-3.5" />
                Vegetarian
              </button>
              <button
                type="button"
                onClick={() => setDietaryFilter(dietaryFilter === 'non-veg' ? 'all' : 'non-veg')}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded text-xs font-medium border transition-colors ${
                  dietaryFilter === 'non-veg'
                    ? 'border-[#C69A55] bg-[#C69A55]/20 text-[#E6BE7A]'
                    : 'border-white/15 text-[#B9ADA1] hover:text-[#F6EFE5]'
                }`}
              >
                Non-Vegetarian
              </button>
              <button
                type="button"
                onClick={() => setSpicyOnly((v) => !v)}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded text-xs font-medium border transition-colors ${
                  spicyOnly
                    ? 'border-[#C69A55] bg-[#C69A55]/20 text-[#E6BE7A]'
                    : 'border-white/15 text-[#B9ADA1] hover:text-[#F6EFE5]'
                }`}
              >
                <Flame className="w-3.5 h-3.5" />
                Spicy
              </button>
              <button
                type="button"
                onClick={() => setSpecialOnly((v) => !v)}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded text-xs font-medium border transition-colors ${
                  specialOnly
                    ? 'border-[#C69A55] bg-[#C69A55]/20 text-[#E6BE7A]'
                    : 'border-white/15 text-[#B9ADA1] hover:text-[#F6EFE5]'
                }`}
              >
                <Sparkles className="w-3.5 h-3.5" />
                Chef&apos;s Special
              </button>
              <button
                type="button"
                onClick={() => setBestsellerOnly((v) => !v)}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded text-xs font-medium border transition-colors ${
                  bestsellerOnly
                    ? 'border-[#C69A55] bg-[#C69A55]/20 text-[#E6BE7A]'
                    : 'border-white/15 text-[#B9ADA1] hover:text-[#F6EFE5]'
                }`}
              >
                <Star className="w-3.5 h-3.5" />
                Bestsellers
              </button>
            </div>

            <div className="flex items-center gap-3 text-xs text-[#B9ADA1]">
              <span className="tabular-nums">{filteredProducts.length} dishes found</span>
              {(selectedCategory !== 'all' ||
                searchQuery ||
                dietaryFilter !== 'all' ||
                spicyOnly ||
                specialOnly ||
                bestsellerOnly ||
                maxPrice < 100) && (
                <button
                  type="button"
                  onClick={resetFilters}
                  className="inline-flex items-center gap-1 text-[#C69A55] hover:text-[#E6BE7A]"
                >
                  <X className="w-3.5 h-3.5" />
                  Clear All
                </button>
              )}
            </div>
          </div>
        </div>

        {/* Product Grid */}
        {loading && products.length === 0 ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {[1, 2, 3, 4, 5, 6].map((n) => (
              <div key={n} className="h-[420px] rounded-xl bg-[#1B1715] animate-pulse border border-white/5" />
            ))}
          </div>
        ) : filteredProducts.length === 0 ? (
          <div className="bg-[#1B1715] border border-[#C69A55]/20 rounded-xl p-12 text-center">
            <h3 className="font-display text-2xl font-semibold text-[#F6EFE5] mb-2">No Matching Dishes Found</h3>
            <p className="text-sm text-[#B9ADA1] mb-6">
              Try adjusting your dietary filters, price slider, or search terms.
            </p>
            <button
              type="button"
              onClick={resetFilters}
              className="px-6 py-2.5 rounded-md bg-[#C69A55] text-[#11100F] text-xs font-semibold uppercase tracking-wider"
            >
              Reset Menu Filters
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 sm:gap-8">
            {filteredProducts.map((product) => (
              <ProductCard key={product.id} product={product} onQuickView={setQuickViewProduct} />
            ))}
          </div>
        )}
      </div>

      <QuickViewModal product={quickViewProduct} onClose={() => setQuickViewProduct(null)} />
    </div>
  );
}
