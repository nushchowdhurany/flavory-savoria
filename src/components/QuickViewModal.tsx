'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { AnimatePresence, motion } from 'motion/react';
import { Clock, Minus, Plus, ShoppingBag, Star, X } from 'lucide-react';
import { useCart } from '../context/CartContext';
import { useToast } from '../context/ToastContext';
import type { Product, ProductVariation, SelectedCustomization } from '../types/restaurant';
import { DishImage } from './DishImage';

interface QuickViewModalProps {
  product: Product | null;
  onClose: () => void;
}

export function QuickViewModal({ product, onClose }: QuickViewModalProps) {
  const { addToCart, setDrawerOpen } = useCart();
  const { showToast } = useToast();

  const [selectedVariation, setSelectedVariation] = useState<ProductVariation | null>(null);
  const [selectedCustomizations, setSelectedCustomizations] = useState<SelectedCustomization[]>([]);
  const [instructions, setInstructions] = useState('');
  const [quantity, setQuantity] = useState(1);

  useEffect(() => {
    if (!product) return;
    setSelectedVariation(product.variations && product.variations.length > 0 ? product.variations[0] : null);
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
    setInstructions('');
    setQuantity(1);
  }, [product]);

  if (!product) return null;

  const basePrice =
    product.discountPrice !== null && product.discountPrice !== undefined && product.discountPrice > 0
      ? product.discountPrice
      : product.price;
  const variationPrice = selectedVariation?.additionalPrice ?? 0;
  const customPrice = selectedCustomizations.reduce((sum, c) => sum + c.additionalPrice, 0);
  const unitPrice = Math.max(0, basePrice + variationPrice + customPrice);
  const activeImage = selectedVariation?.image || product.images[0];

  const handleToggleOption = (
    groupId: string,
    groupTitle: string,
    type: 'single' | 'multiple',
    option: { id: string; label: string; additionalPrice: number }
  ) => {
    setSelectedCustomizations((prev) => {
      if (type === 'single') {
        const filtered = prev.filter((item) => item.groupId !== groupId);
        return [...filtered, { groupId, groupTitle, optionId: option.id, label: option.label, additionalPrice: option.additionalPrice }];
      }
      const exists = prev.some((item) => item.groupId === groupId && item.optionId === option.id);
      if (exists) {
        return prev.filter((item) => !(item.groupId === groupId && item.optionId === option.id));
      }
      return [...prev, { groupId, groupTitle, optionId: option.id, label: option.label, additionalPrice: option.additionalPrice }];
    });
  };

  const handleAdd = () => {
    addToCart({
      product,
      quantity,
      variation: selectedVariation,
      customizations: selectedCustomizations,
      specialInstructions: instructions,
    });
    showToast('Added to Bag', `${quantity} × ${product.name} added to your order.`);
    onClose();
    setDrawerOpen(true);
  };

  return (
    <AnimatePresence>
      <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={onClose}
          className="fixed inset-0 bg-black/75 backdrop-blur-xs"
        />
        <motion.div
          initial={{ opacity: 0, scale: 0.96, y: 12 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.96, y: 12 }}
          transition={{ duration: 0.2 }}
          className="relative z-10 max-w-3xl w-full bg-[#1B1715] border border-[#C69A55]/30 rounded-xl overflow-hidden shadow-2xl max-h-[90vh] flex flex-col md:flex-row"
        >
          <button
            type="button"
            onClick={onClose}
            className="absolute top-3 right-3 z-20 w-8 h-8 rounded-full bg-[#11100F]/80 text-[#F6EFE5] hover:text-[#C69A55] flex items-center justify-center"
            aria-label="Close quick view"
          >
            <X className="w-4 h-4" />
          </button>

          <div className="md:w-1/2 bg-[#11100F] relative">
            <DishImage src={activeImage} alt={product.name} className="w-full h-64 md:h-full object-cover" />
          </div>

          <div className="md:w-1/2 p-6 overflow-y-auto flex flex-col">
            <div className="flex items-center gap-3 text-xs text-[#B9ADA1] mb-1.5">
              <span className="uppercase tracking-[0.12em] text-[#C69A55] font-medium">{product.categoryName}</span>
              <span aria-hidden="true">·</span>
              <span className="inline-flex items-center gap-1 tabular-nums">
                <Clock className="w-3.5 h-3.5 text-[#C69A55]" />
                {product.preparationTime ?? 15} min
              </span>
              <span aria-hidden="true">·</span>
              <span className="inline-flex items-center gap-1 tabular-nums text-[#E6BE7A]">
                <Star className="w-3.5 h-3.5 fill-[#C69A55] text-[#C69A55]" />
                {(product.rating ?? 4.8).toFixed(1)}
              </span>
            </div>

            <h2 className="font-display text-2xl font-semibold text-[#F6EFE5] mb-2">{product.name}</h2>
            <p className="text-sm text-[#B9ADA1] leading-relaxed mb-4">{product.shortDescription}</p>

            {product.variations && product.variations.length > 0 && (
              <div className="mb-4">
                <p className="text-xs uppercase tracking-wider text-[#F6EFE5] font-semibold mb-2">Selection</p>
                <div className="grid grid-cols-1 gap-2">
                  {product.variations.map((v) => {
                    const active = selectedVariation?.id === v.id;
                    return (
                      <button
                        key={v.id}
                        type="button"
                        onClick={() => setSelectedVariation(v)}
                        className={`flex items-center justify-between px-3 py-2 rounded-md border text-xs transition-colors ${
                          active
                            ? 'border-[#C69A55] bg-[#C69A55]/15 text-[#F6EFE5]'
                            : 'border-white/10 bg-[#211C19] text-[#B9ADA1] hover:border-[#C69A55]/40'
                        }`}
                      >
                        <span>{v.name}</span>
                        <span className="tabular-nums text-[#E6BE7A]">
                          {v.additionalPrice === 0
                            ? 'Included'
                            : `${v.additionalPrice > 0 ? '+' : ''}$${v.additionalPrice.toFixed(2)}`}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {product.customizationGroups?.map((group) => (
              <div key={group.id} className="mb-4">
                <p className="text-xs uppercase tracking-wider text-[#F6EFE5] font-semibold mb-2">
                  {group.title}
                </p>
                <div className="flex flex-wrap gap-2">
                  {group.options.map((opt) => {
                    const selected = selectedCustomizations.some(
                      (c) => c.groupId === group.id && c.optionId === opt.id
                    );
                    return (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => handleToggleOption(group.id, group.title, group.type, opt)}
                        className={`px-3 py-1.5 rounded text-xs border transition-colors ${
                          selected
                            ? 'border-[#C69A55] bg-[#C69A55] text-[#11100F] font-semibold'
                            : 'border-white/15 bg-[#211C19] text-[#B9ADA1] hover:border-[#C69A55]/50'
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

            <div className="mb-4">
              <label className="block text-xs uppercase tracking-wider text-[#F6EFE5] font-semibold mb-1.5">
                Special Preparation Note
              </label>
              <input
                type="text"
                value={instructions}
                onChange={(e) => setInstructions(e.target.value)}
                placeholder="e.g., Sauce on the side, extra crisp..."
                className="w-full bg-[#11100F] border border-white/15 rounded-md px-3 py-2 text-xs text-[#F6EFE5] placeholder-[#B9ADA1]/50 focus:outline-none focus:border-[#C69A55]"
              />
            </div>

            <div className="mt-auto pt-4 border-t border-white/10 space-y-3">
              <div className="flex items-center justify-between">
                <div className="inline-flex items-center border border-[#C69A55]/30 rounded-md bg-[#11100F]">
                  <button
                    type="button"
                    onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                    className="p-2 text-[#B9ADA1] hover:text-[#F6EFE5]"
                    aria-label="Decrease quantity"
                  >
                    <Minus className="w-3.5 h-3.5" />
                  </button>
                  <span className="px-3 text-sm font-medium tabular-nums">{quantity}</span>
                  <button
                    type="button"
                    onClick={() => setQuantity((q) => q + 1)}
                    className="p-2 text-[#B9ADA1] hover:text-[#F6EFE5]"
                    aria-label="Increase quantity"
                  >
                    <Plus className="w-3.5 h-3.5" />
                  </button>
                </div>

                <span className="text-xl font-semibold text-[#E6BE7A] tabular-nums">
                  ${(unitPrice * quantity).toFixed(2)}
                </span>
              </div>

              <div className="flex items-center gap-3">
                <button
                  type="button"
                  onClick={handleAdd}
                  className="flex-1 inline-flex items-center justify-center gap-2 py-2.5 rounded-md bg-[#C69A55] hover:bg-[#E6BE7A] text-[#11100F] text-xs font-semibold uppercase tracking-wider transition-colors"
                >
                  <ShoppingBag className="w-4 h-4" />
                  Add to Order
                </button>
                <Link
                  href={`/menu/${product.slug}`}
                  onClick={onClose}
                  className="px-4 py-2.5 rounded-md border border-[#C69A55]/35 text-[#F6EFE5] hover:border-[#C69A55] text-xs font-medium whitespace-nowrap"
                >
                  Full Details
                </Link>
              </div>
            </div>
          </div>
        </motion.div>
      </div>
    </AnimatePresence>
  );
}
