'use client';

import Link from 'next/link';
import { AnimatePresence, motion } from 'motion/react';
import { ArrowRight, Minus, Plus, ShoppingBag, Trash2, X } from 'lucide-react';
import { useCart } from '../context/CartContext';
import { useStore } from '../context/StoreContext';
import { DishImage } from './DishImage';

export function CartDrawer() {
  const { items, isDrawerOpen, setDrawerOpen, updateQuantity, removeFromCart, subtotal, deliveryFee, discount, total } =
    useCart();
  const { settings } = useStore();

  const freeRemaining = Math.max(0, settings.freeDeliveryThreshold - subtotal);

  return (
    <AnimatePresence>
      {isDrawerOpen && (
        <div className="fixed inset-0 z-50 flex justify-end">
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setDrawerOpen(false)}
            className="fixed inset-0 bg-black/70 backdrop-blur-xs"
          />

          <motion.aside
            initial={{ x: '100%' }}
            animate={{ x: 0 }}
            exit={{ x: '100%' }}
            transition={{ type: 'spring', damping: 28, stiffness: 280 }}
            className="relative w-full max-w-md bg-[#11100F] border-l border-[#C69A55]/25 h-full flex flex-col z-10 shadow-2xl"
            aria-label="Shopping Cart Drawer"
          >
            <div className="px-6 py-5 border-b border-[#C69A55]/15 flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <ShoppingBag className="w-5 h-5 text-[#C69A55]" />
                <h2 className="font-display text-xl font-semibold text-[#F6EFE5]">Your Culinary Order</h2>
              </div>
              <button
                type="button"
                onClick={() => setDrawerOpen(false)}
                className="p-1.5 text-[#B9ADA1] hover:text-[#F6EFE5] rounded transition-colors"
                aria-label="Close cart drawer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {items.length > 0 && (
              <div className="px-6 py-2.5 bg-[#1B1715] border-b border-[#C69A55]/10 text-xs text-[#B9ADA1]">
                {freeRemaining > 0 ? (
                  <span>
                    Add <strong className="text-[#E6BE7A] tabular-nums">${freeRemaining.toFixed(2)}</strong> more for complimentary delivery.
                  </span>
                ) : (
                  <span className="text-[#C69A55] font-medium">Complimentary delivery unlocked on this order.</span>
                )}
              </div>
            )}

            <div className="flex-1 overflow-y-auto px-6 py-4 space-y-4">
              {items.length === 0 ? (
                <div className="h-full flex flex-col items-center justify-center text-center py-12">
                  <div className="w-16 h-16 rounded-full bg-[#1B1715] border border-[#C69A55]/20 flex items-center justify-center mb-4">
                    <ShoppingBag className="w-7 h-7 text-[#C69A55]" />
                  </div>
                  <h3 className="font-display text-xl text-[#F6EFE5] mb-2">Your Table Bag Is Empty</h3>
                  <p className="text-sm text-[#B9ADA1] max-w-xs mb-6">
                    Explore our wood-fired pizzas, prime steaks, and handmade pastas to begin your order.
                  </p>
                  <Link
                    href="/menu"
                    onClick={() => setDrawerOpen(false)}
                    className="px-6 py-2.5 rounded-md bg-[#C69A55] hover:bg-[#E6BE7A] text-[#11100F] text-xs font-semibold uppercase tracking-[0.12em] transition-colors"
                  >
                    Explore Menu
                  </Link>
                </div>
              ) : (
                items.map((item) => (
                  <div
                    key={item.cartItemId}
                    className="flex gap-3.5 bg-[#1B1715] border border-[#C69A55]/15 rounded-lg p-3.5"
                  >
                    <DishImage
                      src={item.image}
                      alt={item.name}
                      className="w-20 h-20 rounded-md object-cover shrink-0"
                    />
                    <div className="flex-1 min-w-0">
                      <div className="flex items-start justify-between gap-2">
                        <Link
                          href={`/menu/${item.slug}`}
                          onClick={() => setDrawerOpen(false)}
                          className="font-display text-base font-semibold text-[#F6EFE5] hover:text-[#C69A55] truncate"
                        >
                          {item.name}
                        </Link>
                        <button
                          type="button"
                          onClick={() => removeFromCart(item.cartItemId)}
                          className="text-[#B9ADA1] hover:text-[#E57373] p-0.5 transition-colors"
                          aria-label={`Remove ${item.name}`}
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>

                      {item.selectedVariation && (
                        <p className="text-xs text-[#C69A55] mt-0.5">{item.selectedVariation.name}</p>
                      )}
                      {item.selectedCustomizations.length > 0 && (
                        <p className="text-xs text-[#B9ADA1] mt-0.5 line-clamp-2">
                          {item.selectedCustomizations.map((c) => c.label).join(' · ')}
                        </p>
                      )}
                      {item.specialInstructions && (
                        <p className="text-[11px] italic text-[#B9ADA1]/80 mt-0.5 truncate">
                          Note: {item.specialInstructions}
                        </p>
                      )}

                      <div className="flex items-center justify-between mt-3">
                        <div className="inline-flex items-center border border-[#C69A55]/25 rounded bg-[#11100F]">
                          <button
                            type="button"
                            onClick={() => updateQuantity(item.cartItemId, item.quantity - 1)}
                            className="p-1.5 text-[#B9ADA1] hover:text-[#F6EFE5]"
                            aria-label="Decrease quantity"
                          >
                            <Minus className="w-3 h-3" />
                          </button>
                          <span className="px-2.5 text-xs font-medium text-[#F6EFE5] tabular-nums">
                            {item.quantity}
                          </span>
                          <button
                            type="button"
                            onClick={() => updateQuantity(item.cartItemId, item.quantity + 1)}
                            className="p-1.5 text-[#B9ADA1] hover:text-[#F6EFE5]"
                            aria-label="Increase quantity"
                          >
                            <Plus className="w-3 h-3" />
                          </button>
                        </div>
                        <span className="text-sm font-semibold text-[#E6BE7A] tabular-nums">
                          ${(item.unitPrice * item.quantity).toFixed(2)}
                        </span>
                      </div>
                    </div>
                  </div>
                ))
              )}
            </div>

            {items.length > 0 && (
              <div className="p-6 border-t border-[#C69A55]/20 bg-[#1B1715] space-y-4">
                <div className="space-y-2 text-sm">
                  <div className="flex justify-between text-[#B9ADA1]">
                    <span>Subtotal</span>
                    <span className="tabular-nums text-[#F6EFE5]">${subtotal.toFixed(2)}</span>
                  </div>
                  <div className="flex justify-between text-[#B9ADA1]">
                    <span>Delivery Fee</span>
                    <span className="tabular-nums text-[#F6EFE5]">
                      {deliveryFee === 0 ? 'Complimentary' : `$${deliveryFee.toFixed(2)}`}
                    </span>
                  </div>
                  {discount > 0 && (
                    <div className="flex justify-between text-[#C69A55]">
                      <span>Coupon Discount</span>
                      <span className="tabular-nums">-${discount.toFixed(2)}</span>
                    </div>
                  )}
                  <div className="flex justify-between text-base font-semibold text-[#F6EFE5] pt-2 border-t border-white/10">
                    <span>Estimated Total</span>
                    <span className="text-[#E6BE7A] tabular-nums">${total.toFixed(2)}</span>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <Link
                    href="/cart"
                    onClick={() => setDrawerOpen(false)}
                    className="text-center py-3 rounded-md border border-[#C69A55]/40 text-[#F6EFE5] hover:border-[#C69A55] text-xs font-semibold uppercase tracking-wider transition-colors"
                  >
                    View Cart
                  </Link>
                  <Link
                    href="/checkout"
                    onClick={() => setDrawerOpen(false)}
                    className="inline-flex items-center justify-center gap-1.5 py-3 rounded-md bg-[#C69A55] hover:bg-[#E6BE7A] text-[#11100F] text-xs font-semibold uppercase tracking-wider transition-colors"
                  >
                    Checkout
                    <ArrowRight className="w-3.5 h-3.5" />
                  </Link>
                </div>
              </div>
            )}
          </motion.aside>
        </div>
      )}
    </AnimatePresence>
  );
}
