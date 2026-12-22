'use client';

import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { validateCouponCode } from '../services/firestoreService';
import type { CartItem, Coupon, Product, ProductVariation, SelectedCustomization } from '../types/restaurant';
import { useStore } from './StoreContext';

interface CartContextValue {
  items: CartItem[];
  isDrawerOpen: boolean;
  setDrawerOpen: (open: boolean) => void;
  totalCount: number;
  subtotal: number;
  deliveryFee: number;
  discount: number;
  appliedCoupon: Coupon | null;
  total: number;
  addToCart: (params: {
    product: Product;
    quantity: number;
    variation?: ProductVariation | null;
    customizations?: SelectedCustomization[];
    specialInstructions?: string;
  }) => void;
  updateQuantity: (cartItemId: string, quantity: number) => void;
  updateCartItemCustomizations: (
    cartItemId: string,
    variation: ProductVariation | null,
    customizations: SelectedCustomization[],
    specialInstructions: string
  ) => void;
  removeFromCart: (cartItemId: string) => void;
  clearCart: () => void;
  applyCoupon: (code: string) => Promise<Coupon>;
  removeCoupon: () => void;
}

const CartContext = createContext<CartContextValue | undefined>(undefined);
const CART_STORAGE_KEY = 'flavory_savoria_cart_v1';
const LEGACY_CART_KEY = 'aurelia_cart_v1';

export function CartProvider({ children }: { children: React.ReactNode }) {
  const { settings } = useStore();
  const [items, setItems] = useState<CartItem[]>([]);
  const [isDrawerOpen, setDrawerOpen] = useState(false);
  const [appliedCoupon, setAppliedCoupon] = useState<Coupon | null>(null);
  const hydratedRef = useRef(false);

  useEffect(() => {
    try {
      const saved = window.localStorage.getItem(CART_STORAGE_KEY) || window.localStorage.getItem(LEGACY_CART_KEY);
      if (saved) {
        setItems(JSON.parse(saved) as CartItem[]);
      }
    } catch {
      // ignore storage errors
    } finally {
      hydratedRef.current = true;
    }
  }, []);

  useEffect(() => {
    if (!hydratedRef.current) return;
    try {
      window.localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(items));
    } catch {
      // ignore
    }
  }, [items]);

  const addToCart = useCallback(
    ({
      product,
      quantity,
      variation = null,
      customizations = [],
      specialInstructions = '',
    }: {
      product: Product;
      quantity: number;
      variation?: ProductVariation | null;
      customizations?: SelectedCustomization[];
      specialInstructions?: string;
    }) => {
      const basePrice =
        product.discountPrice !== null && product.discountPrice !== undefined && product.discountPrice > 0
          ? product.discountPrice
          : product.price;
      const variationPrice = variation?.additionalPrice ?? 0;
      const customPrice = customizations.reduce((sum, c) => sum + c.additionalPrice, 0);
      const additionalPrice = Number((variationPrice + customPrice).toFixed(2));
      const unitPrice = Math.max(0, Number((basePrice + additionalPrice).toFixed(2)));
      const displayImage = variation?.image || product.images[0] || '';

      const signatureKey = JSON.stringify({
        pid: product.id,
        vid: variation?.id || '',
        cids: customizations.map((c) => `${c.groupId}:${c.optionId}`).sort(),
        inst: specialInstructions.trim(),
      });

      setItems((prev) => {
        const existingIndex = prev.findIndex((i) => i.cartItemId === signatureKey);
        if (existingIndex >= 0) {
          const updated = [...prev];
          updated[existingIndex] = {
            ...updated[existingIndex],
            quantity: updated[existingIndex].quantity + quantity,
          };
          return updated;
        }
        return [
          ...prev,
          {
            cartItemId: signatureKey,
            productId: product.id,
            name: product.name,
            slug: product.slug,
            image: displayImage,
            basePrice,
            selectedVariation: variation,
            selectedCustomizations: customizations,
            specialInstructions: specialInstructions.trim(),
            quantity,
            unitPrice,
            additionalPrice,
          },
        ];
      });
    },
    []
  );

  const updateQuantity = useCallback((cartItemId: string, quantity: number) => {
    if (quantity <= 0) {
      setItems((prev) => prev.filter((item) => item.cartItemId !== cartItemId));
      return;
    }
    setItems((prev) =>
      prev.map((item) => (item.cartItemId === cartItemId ? { ...item, quantity } : item))
    );
  }, []);

  const updateCartItemCustomizations = useCallback(
    (
      cartItemId: string,
      variation: ProductVariation | null,
      customizations: SelectedCustomization[],
      specialInstructions: string
    ) => {
      setItems((prev) =>
        prev.map((item) => {
          if (item.cartItemId !== cartItemId) return item;
          const variationPrice = variation?.additionalPrice ?? 0;
          const customPrice = customizations.reduce((sum, c) => sum + c.additionalPrice, 0);
          const additionalPrice = Number((variationPrice + customPrice).toFixed(2));
          const unitPrice = Math.max(0, Number((item.basePrice + additionalPrice).toFixed(2)));
          return {
            ...item,
            selectedVariation: variation,
            selectedCustomizations: customizations,
            specialInstructions: specialInstructions.trim(),
            additionalPrice,
            unitPrice,
            image: variation?.image || item.image,
          };
        })
      );
    },
    []
  );

  const removeFromCart = useCallback((cartItemId: string) => {
    setItems((prev) => prev.filter((item) => item.cartItemId !== cartItemId));
  }, []);

  const clearCart = useCallback(() => {
    setItems([]);
    setAppliedCoupon(null);
  }, []);

  const subtotal = useMemo(
    () => Number(items.reduce((sum, item) => sum + item.unitPrice * item.quantity, 0).toFixed(2)),
    [items]
  );

  const totalCount = useMemo(() => items.reduce((sum, item) => sum + item.quantity, 0), [items]);

  const deliveryFee = useMemo(() => {
    if (items.length === 0) return 0;
    if (subtotal >= settings.freeDeliveryThreshold) return 0;
    return settings.deliveryFee;
  }, [items.length, settings.deliveryFee, settings.freeDeliveryThreshold, subtotal]);

  const discount = useMemo(() => {
    if (!appliedCoupon || subtotal === 0) return 0;
    if (appliedCoupon.minOrderAmount && subtotal < appliedCoupon.minOrderAmount) return 0;
    if (appliedCoupon.discountType === 'percentage') {
      return Number(((subtotal * appliedCoupon.discountValue) / 100).toFixed(2));
    }
    return Number(Math.min(subtotal, appliedCoupon.discountValue).toFixed(2));
  }, [appliedCoupon, subtotal]);

  const total = useMemo(
    () => Math.max(0, Number((subtotal + deliveryFee - discount).toFixed(2))),
    [deliveryFee, discount, subtotal]
  );

  const applyCoupon = useCallback(
    async (code: string) => {
      const coupon = await validateCouponCode(code, subtotal);
      setAppliedCoupon(coupon);
      return coupon;
    },
    [subtotal]
  );

  const removeCoupon = useCallback(() => {
    setAppliedCoupon(null);
  }, []);

  return (
    <CartContext.Provider
      value={{
        items,
        isDrawerOpen,
        setDrawerOpen,
        totalCount,
        subtotal,
        deliveryFee,
        discount,
        appliedCoupon,
        total,
        addToCart,
        updateQuantity,
        updateCartItemCustomizations,
        removeFromCart,
        clearCart,
        applyCoupon,
        removeCoupon,
      }}
    >
      {children}
    </CartContext.Provider>
  );
}

export function useCart() {
  const ctx = useContext(CartContext);
  if (!ctx) throw new Error('useCart must be used within CartProvider');
  return ctx;
}
