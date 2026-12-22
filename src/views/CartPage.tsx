'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { ArrowRight, Edit3, Minus, Plus, ShoppingBag, Tag, Trash2, X } from 'lucide-react';
import { DishImage } from '../components/DishImage';
import { OrnamentDivider } from '../components/OrnamentDivider';
import { useCart } from '../context/CartContext';
import { useStore } from '../context/StoreContext';
import { useToast } from '../context/ToastContext';
import type { CartItem, ProductVariation, SelectedCustomization } from '../types/restaurant';

export function CartPage() {
  const {
    items,
    subtotal,
    deliveryFee,
    discount,
    appliedCoupon,
    total,
    updateQuantity,
    updateCartItemCustomizations,
    removeFromCart,
    applyCoupon,
    removeCoupon,
  } = useCart();
  const { products, settings } = useStore();
  const { showToast } = useToast();

  const [couponCode, setCouponCode] = useState('');
  const [couponLoading, setCouponLoading] = useState(false);

  // Edit customization modal state
  const [editingItem, setEditingItem] = useState<CartItem | null>(null);
  const [editVar, setEditVar] = useState<ProductVariation | null>(null);
  const [editCustoms, setEditCustoms] = useState<SelectedCustomization[]>([]);
  const [editInstructions, setEditInstructions] = useState('');

  const openEditor = (item: CartItem) => {
    setEditingItem(item);
    setEditVar(item.selectedVariation || null);
    setEditCustoms(item.selectedCustomizations);
    setEditInstructions(item.specialInstructions || '');
  };

  const editingProduct = editingItem ? products.find((p) => p.id === editingItem.productId) : null;

  const handleSaveEdit = () => {
    if (!editingItem) return;
    updateCartItemCustomizations(editingItem.cartItemId, editVar, editCustoms, editInstructions);
    setEditingItem(null);
    showToast('Updated Dish', `${editingItem.name} customizations saved.`);
  };

  const handleApplyCoupon = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!couponCode.trim()) return;
    setCouponLoading(true);
    try {
      const coupon = await applyCoupon(couponCode);
      setCouponCode('');
      showToast('Coupon Applied', `Code ${coupon.code} applied to your order.`);
    } catch (error) {
      showToast('Invalid Coupon', error instanceof Error ? error.message : 'Unable to apply coupon.', 'error');
    } finally {
      setCouponLoading(false);
    }
  };

  return (
    <div className="pt-28 pb-20 bg-[#11100F] min-h-screen">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="text-center mb-10">
          <p className="text-xs font-semibold tracking-[0.22em] uppercase text-[#C69A55] mb-2">REVIEW YOUR ORDER</p>
          <h1 className="font-display text-4xl font-bold text-[#FFFFFF] mb-4">Shopping Cart</h1>
          <OrnamentDivider color="burgundy" align="center" />
        </div>

        {items.length === 0 ? (
          <div className="max-w-lg mx-auto bg-[#1B1715] border border-[#C69A55]/20 rounded-xl p-12 text-center">
            <div className="w-16 h-16 rounded-full bg-[#211C19] border border-[#C69A55]/25 flex items-center justify-center mx-auto mb-5">
              <ShoppingBag className="w-7 h-7 text-[#C69A55]" />
            </div>
            <h2 className="font-display text-2xl font-semibold text-[#F6EFE5] mb-2">Your Cart Is Empty</h2>
            <p className="text-sm text-[#B9ADA1] mb-6">
              Discover our dry-aged steaks, handmade pastas, and wood-fired pizzas crafted fresh tonight.
            </p>
            <Link
              href="/menu"
              className="inline-flex items-center gap-2 px-7 py-3 rounded-md bg-[#C69A55] hover:bg-[#E6BE7A] text-[#11100F] text-xs font-bold uppercase tracking-[0.14em] transition-colors"
            >
              Browse Full Menu
              <ArrowRight className="w-4 h-4" />
            </Link>
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
            {/* Cart Items List */}
            <div className="lg:col-span-8 space-y-4">
              {items.map((item) => {
                const liveProd = products.find((p) => p.id === item.productId);
                const outOfStock = liveProd && (!liveProd.available || (liveProd.stock !== undefined && liveProd.stock < item.quantity));
                return (
                  <div
                    key={item.cartItemId}
                    className="bg-[#1B1715] border border-[#C69A55]/20 rounded-xl p-4 sm:p-5 flex flex-col sm:flex-row gap-4 sm:gap-5"
                  >
                    <DishImage
                      src={item.image}
                      alt={item.name}
                      className="w-full sm:w-28 h-40 sm:h-28 rounded-lg object-cover shrink-0"
                    />
                    <div className="flex-1 min-w-0 flex flex-col justify-between">
                      <div>
                        <div className="flex items-start justify-between gap-3">
                          <div>
                            <Link
                              href={`/menu/${item.slug}`}
                              className="font-display text-xl font-semibold text-[#F6EFE5] hover:text-[#C69A55] transition-colors"
                            >
                              {item.name}
                            </Link>
                            {item.selectedVariation && (
                              <p className="text-xs text-[#C69A55] mt-0.5">{item.selectedVariation.name}</p>
                            )}
                          </div>
                          <button
                            type="button"
                            onClick={() => removeFromCart(item.cartItemId)}
                            className="text-[#B9ADA1] hover:text-[#E57373] p-1 transition-colors"
                            aria-label={`Remove ${item.name}`}
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>

                        {item.selectedCustomizations.length > 0 && (
                          <p className="text-xs text-[#B9ADA1] mt-1.5">
                            {item.selectedCustomizations.map((c) => `${c.groupTitle}: ${c.label}`).join(' · ')}
                          </p>
                        )}
                        {item.specialInstructions && (
                          <p className="text-xs italic text-[#B9ADA1]/80 mt-1">Note: {item.specialInstructions}</p>
                        )}
                        {outOfStock && (
                          <p className="text-xs text-[#E57373] mt-1">
                            Limited stock remaining for this item. Please adjust quantity.
                          </p>
                        )}
                      </div>

                      <div className="mt-4 pt-3 border-t border-white/10 flex flex-wrap items-center justify-between gap-3">
                        <div className="flex items-center gap-3">
                          <div className="inline-flex items-center border border-[#C69A55]/30 rounded-md bg-[#11100F]">
                            <button
                              type="button"
                              onClick={() => updateQuantity(item.cartItemId, item.quantity - 1)}
                              className="p-2 text-[#B9ADA1] hover:text-[#F6EFE5]"
                              aria-label="Decrease quantity"
                            >
                              <Minus className="w-3.5 h-3.5" />
                            </button>
                            <span className="px-3 text-sm font-medium tabular-nums">{item.quantity}</span>
                            <button
                              type="button"
                              onClick={() => updateQuantity(item.cartItemId, item.quantity + 1)}
                              className="p-2 text-[#B9ADA1] hover:text-[#F6EFE5]"
                              aria-label="Increase quantity"
                            >
                              <Plus className="w-3.5 h-3.5" />
                            </button>
                          </div>

                          <button
                            type="button"
                            onClick={() => openEditor(item)}
                            className="inline-flex items-center gap-1 text-xs text-[#C69A55] hover:text-[#E6BE7A]"
                          >
                            <Edit3 className="w-3.5 h-3.5" />
                            Edit Options
                          </button>
                        </div>

                        <div className="text-right tabular-nums">
                          <p className="text-xs text-[#B9ADA1]">
                            ${item.unitPrice.toFixed(2)} each
                            {item.additionalPrice !== 0 &&
                              ` (incl. ${item.additionalPrice > 0 ? '+' : ''}$${item.additionalPrice.toFixed(2)})`}
                          </p>
                          <p className="text-lg font-bold text-[#E6BE7A]">
                            ${(item.unitPrice * item.quantity).toFixed(2)}
                          </p>
                        </div>
                      </div>
                    </div>
                  </div>
                );
              })}

              <div className="pt-2">
                <Link
                  href="/menu"
                  className="inline-flex items-center gap-2 text-xs uppercase tracking-[0.14em] text-[#C69A55] hover:text-[#E6BE7A]"
                >
                  ← Continue Shopping
                </Link>
              </div>
            </div>

            {/* Order Summary */}
            <aside className="lg:col-span-4 bg-[#1B1715] border border-[#C69A55]/25 rounded-xl p-6 space-y-5 lg:sticky lg:top-28">
              <h2 className="font-display text-2xl font-semibold text-[#F6EFE5]">Order Summary</h2>

              {/* Coupon Input */}
              <form onSubmit={handleApplyCoupon} className="space-y-2">
                <label className="block text-xs uppercase tracking-wider text-[#B9ADA1]">
                  Promotional Code (Try <span className="text-[#C69A55]">SAVORIA10</span>)
                </label>
                <div className="flex gap-2">
                  <div className="relative flex-1">
                    <Tag className="w-3.5 h-3.5 text-[#C69A55] absolute left-3 top-1/2 -translate-y-1/2" />
                    <input
                      type="text"
                      value={couponCode}
                      onChange={(e) => setCouponCode(e.target.value.toUpperCase())}
                      placeholder="Enter code"
                      className="w-full bg-[#11100F] border border-white/15 rounded-md pl-9 pr-3 py-2 text-xs text-[#F6EFE5] placeholder-[#B9ADA1]/50 focus:outline-none focus:border-[#C69A55]"
                    />
                  </div>
                  <button
                    type="submit"
                    disabled={couponLoading}
                    className="px-4 py-2 rounded-md border border-[#C69A55] text-[#E6BE7A] hover:bg-[#C69A55] hover:text-[#11100F] text-xs font-semibold uppercase tracking-wider transition-colors"
                  >
                    Apply
                  </button>
                </div>
                {appliedCoupon && (
                  <div className="flex items-center justify-between text-xs text-[#C69A55] bg-[#11100F] px-3 py-2 rounded border border-[#C69A55]/30">
                    <span>
                      Code <strong>{appliedCoupon.code}</strong> active
                    </span>
                    <button type="button" onClick={removeCoupon} className="underline hover:text-[#E6BE7A]">
                      Remove
                    </button>
                  </div>
                )}
              </form>

              <div className="space-y-2.5 text-sm pt-3 border-t border-white/10">
                <div className="flex justify-between text-[#B9ADA1]">
                  <span>Subtotal</span>
                  <span className="tabular-nums text-[#F6EFE5]">${subtotal.toFixed(2)}</span>
                </div>
                <div className="flex justify-between text-[#B9ADA1]">
                  <span>Delivery Fee (Free over ${settings.freeDeliveryThreshold})</span>
                  <span className="tabular-nums text-[#F6EFE5]">
                    {deliveryFee === 0 ? 'Complimentary' : `$${deliveryFee.toFixed(2)}`}
                  </span>
                </div>
                {discount > 0 && (
                  <div className="flex justify-between text-[#C69A55]">
                    <span>Discount</span>
                    <span className="tabular-nums">-${discount.toFixed(2)}</span>
                  </div>
                )}
                <div className="flex justify-between text-lg font-bold text-[#FFFFFF] pt-3 border-t border-white/10">
                  <span>Final Total</span>
                  <span className="text-[#E6BE7A] tabular-nums">${total.toFixed(2)}</span>
                </div>
              </div>

              <Link
                href="/checkout"
                className="w-full inline-flex items-center justify-center gap-2 py-3.5 rounded-md bg-[#C69A55] hover:bg-[#E6BE7A] text-[#11100F] text-xs font-bold uppercase tracking-[0.14em] transition-colors"
              >
                Proceed to Checkout
                <ArrowRight className="w-4 h-4" />
              </Link>
            </aside>
          </div>
        )}
      </div>

      {/* Edit Customization Modal */}
      {editingItem && editingProduct && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-xs">
          <div className="max-w-lg w-full bg-[#1B1715] border border-[#C69A55]/35 rounded-xl p-6 space-y-5 max-h-[85vh] overflow-y-auto">
            <div className="flex items-center justify-between border-b border-white/10 pb-3">
              <h3 className="font-display text-xl font-semibold text-[#F6EFE5]">Edit {editingItem.name}</h3>
              <button
                type="button"
                onClick={() => setEditingItem(null)}
                className="text-[#B9ADA1] hover:text-[#F6EFE5]"
                aria-label="Close customization editor"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {editingProduct.variations && editingProduct.variations.length > 0 && (
              <div>
                <p className="text-xs uppercase tracking-wider text-[#C69A55] mb-2">Variation</p>
                <div className="space-y-2">
                  {editingProduct.variations.map((v) => (
                    <button
                      key={v.id}
                      type="button"
                      onClick={() => setEditVar(v)}
                      className={`w-full flex items-center justify-between px-3 py-2 rounded border text-xs ${
                        editVar?.id === v.id
                          ? 'border-[#C69A55] bg-[#C69A55]/15 text-[#F6EFE5]'
                          : 'border-white/10 text-[#B9ADA1]'
                      }`}
                    >
                      <span>{v.name}</span>
                      <span className="tabular-nums">
                        {v.additionalPrice === 0 ? 'Base' : `+$${v.additionalPrice.toFixed(2)}`}
                      </span>
                    </button>
                  ))}
                </div>
              </div>
            )}

            {editingProduct.customizationGroups?.map((group) => (
              <div key={group.id}>
                <p className="text-xs uppercase tracking-wider text-[#C69A55] mb-2">{group.title}</p>
                <div className="flex flex-wrap gap-2">
                  {group.options.map((opt) => {
                    const active = editCustoms.some((c) => c.groupId === group.id && c.optionId === opt.id);
                    return (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => {
                          setEditCustoms((prev) => {
                            if (group.type === 'single') {
                              return [
                                ...prev.filter((c) => c.groupId !== group.id),
                                {
                                  groupId: group.id,
                                  groupTitle: group.title,
                                  optionId: opt.id,
                                  label: opt.label,
                                  additionalPrice: opt.additionalPrice,
                                },
                              ];
                            }
                            if (active) {
                              return prev.filter((c) => !(c.groupId === group.id && c.optionId === opt.id));
                            }
                            return [
                              ...prev,
                              {
                                groupId: group.id,
                                groupTitle: group.title,
                                optionId: opt.id,
                                label: opt.label,
                                additionalPrice: opt.additionalPrice,
                              },
                            ];
                          });
                        }}
                        className={`px-3 py-1.5 rounded text-xs border ${
                          active
                            ? 'border-[#C69A55] bg-[#C69A55] text-[#11100F] font-semibold'
                            : 'border-white/15 text-[#B9ADA1]'
                        }`}
                      >
                        {opt.label}
                      </button>
                    );
                  })}
                </div>
              </div>
            ))}

            <div>
              <label className="block text-xs uppercase tracking-wider text-[#C69A55] mb-1.5">
                Special Instructions
              </label>
              <input
                type="text"
                value={editInstructions}
                onChange={(e) => setEditInstructions(e.target.value)}
                className="w-full bg-[#11100F] border border-white/15 rounded-md px-3 py-2 text-sm text-[#F6EFE5]"
              />
            </div>

            <div className="flex justify-end gap-3 pt-2">
              <button
                type="button"
                onClick={() => setEditingItem(null)}
                className="px-4 py-2 rounded border border-white/15 text-xs text-[#B9ADA1]"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleSaveEdit}
                className="px-5 py-2 rounded bg-[#C69A55] text-[#11100F] text-xs font-bold uppercase tracking-wider"
              >
                Save Changes
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
