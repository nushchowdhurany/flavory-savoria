'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import {
  ArrowRight,
  CheckCircle2,
  CreditCard,
  Lock,
  MapPin,
  ShieldCheck,
  Smartphone,
  Store,
  Truck,
} from 'lucide-react';
import { authorizeOnlinePaymentAction, validateCheckoutOrderAction } from '@/src/app/actions/restaurant';
import { DishImage } from '../components/DishImage';
import { OrnamentDivider } from '../components/OrnamentDivider';
import { useAuth } from '../context/AuthContext';
import { useCart } from '../context/CartContext';
import { useStore } from '../context/StoreContext';
import { useToast } from '../context/ToastContext';
import { createOrderAtomic } from '../services/firestoreService';
import { OrderStatus, type Order } from '../types/restaurant';

type PaymentMethodType = 'cod' | 'pickup_cash' | 'bkash' | 'sslcommerz' | 'card';

export function CheckoutPage() {
  const { items, subtotal, deliveryFee, discount, appliedCoupon, clearCart } = useCart();
  const { user, profile, signInWithGoogle } = useAuth();
  const { settings } = useStore();
  const { showToast } = useToast();

  const [orderType, setOrderType] = useState<'delivery' | 'pickup'>('delivery');
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [street, setStreet] = useState('');
  const [city, setCity] = useState('Dhaka');
  const [instructions, setInstructions] = useState('');
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethodType>('cod');
  const [gatewayTrxId, setGatewayTrxId] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [confirmedOrder, setConfirmedOrder] = useState<Order | null>(null);

  useEffect(() => {
    if (profile) {
      if (!fullName) setFullName(profile.name || '');
      if (!email) setEmail(profile.email || '');
      if (!phone && profile.phone) setPhone(profile.phone);
      if (profile.addresses && profile.addresses.length > 0 && !street) {
        setStreet(profile.addresses[0].street);
        setCity(profile.addresses[0].city);
      }
    }
  }, [profile, email, fullName, phone, street]);

  useEffect(() => {
    if (orderType === 'pickup' && paymentMethod === 'cod') {
      setPaymentMethod('pickup_cash');
    } else if (orderType === 'delivery' && paymentMethod === 'pickup_cash') {
      setPaymentMethod('cod');
    }
  }, [orderType, paymentMethod]);

  const effectiveDeliveryFee = orderType === 'pickup' ? 0 : deliveryFee;
  const finalTotal = Math.max(0, Number((subtotal + effectiveDeliveryFee - discount).toFixed(2)));

  const handlePlaceOrder = async (e: React.FormEvent) => {
    e.preventDefault();
    if (submitting || items.length === 0) return;

    const isOnlineGateway = paymentMethod === 'bkash' || paymentMethod === 'sslcommerz' || paymentMethod === 'card';
    if (isOnlineGateway && gatewayTrxId.trim().length < 4) {
      showToast(
        'Transaction Reference Needed',
        'Enter your transaction ID (or test code e.g. TRX8492) to verify online payment.',
        'error'
      );
      return;
    }

    setSubmitting(true);

    try {
      const serverCheck = await validateCheckoutOrderAction({
        fullName,
        email,
        phone,
        orderType,
        street,
        city,
        instructions,
        items: items.map((i) => ({ quantity: i.quantity, unitPrice: i.unitPrice })),
        subtotal,
        deliveryFee: effectiveDeliveryFee,
        discount,
      });

      if (!serverCheck.ok || !serverCheck.data) {
        throw new Error(serverCheck.error || 'Could not validate checkout order.');
      }

      const { orderNumber, sanitizedTotal, estimatedPrepMinutes } = serverCheck.data;
      let paymentStatus: 'Pending' | 'Paid' = 'Pending';
      let paymentReference = '';

      if (isOnlineGateway) {
        const authResult = await authorizeOnlinePaymentAction({
          orderNumber,
          amount: sanitizedTotal,
          method: paymentMethod,
          transactionRef: gatewayTrxId.trim(),
        });
        if (!authResult.ok || !authResult.data) {
          throw new Error(authResult.error || 'Online payment verification failed.');
        }
        paymentStatus = 'Paid';
        paymentReference = authResult.data.paymentReference;
      }

      const savedOrder = await createOrderAtomic({
        orderNumber,
        userId: user?.uid || 'guest',
        customerDetails: {
          fullName: fullName.trim(),
          email: email.trim(),
          phone: phone.trim(),
        },
        items: items.map((item) => ({
          productId: item.productId,
          name: item.name,
          image: item.image,
          quantity: item.quantity,
          unitPrice: item.unitPrice,
          additionalPrice: item.additionalPrice,
          variationName: item.selectedVariation?.name || '',
          variationSku: item.selectedVariation?.sku || '',
          customizations: item.selectedCustomizations.map((c) => `${c.groupTitle}: ${c.label}`),
          specialInstructions: item.specialInstructions || '',
        })),
        orderType,
        deliveryAddress:
          orderType === 'delivery'
            ? { street: street.trim(), city: city.trim(), instructions: instructions.trim() }
            : { street: settings.address, city: 'Restaurant Pickup', instructions: instructions.trim() },
        subtotal,
        deliveryFee: effectiveDeliveryFee,
        discount,
        couponCode: appliedCoupon?.code || '',
        total: finalTotal,
        paymentMethod,
        paymentStatus,
        paymentReference,
        orderStatus: OrderStatus.ORDER_PLACED,
        estimatedPrepMinutes,
      });

      clearCart();
      setConfirmedOrder(savedOrder);
      showToast('Order Confirmed', `Order ${savedOrder.orderNumber} has been sent to our kitchen.`);
    } catch (error) {
      showToast(
        'Checkout Error',
        error instanceof Error ? error.message : 'Could not complete order. Please try again.',
        'error'
      );
    } finally {
      setSubmitting(false);
    }
  };

  if (confirmedOrder) {
    return (
      <div className="pt-28 pb-20 bg-[#11100F] min-h-screen">
        <div className="max-w-2xl mx-auto px-4">
          <div className="bg-[#1B1715] border border-[#C69A55]/40 rounded-xl p-8 sm:p-10 text-center space-y-6">
            <div className="w-16 h-16 rounded-full bg-[#C69A55]/15 border border-[#C69A55] flex items-center justify-center mx-auto">
              <CheckCircle2 className="w-8 h-8 text-[#C69A55]" />
            </div>
            <div>
              <p className="text-xs uppercase tracking-[0.2em] text-[#C69A55] font-semibold mb-1">
                KITCHEN TICKET CONFIRMED
              </p>
              <h1 className="font-display text-3xl sm:text-4xl font-bold text-[#FFFFFF]">Thank You For Your Order</h1>
              <p className="text-sm text-[#B9ADA1] mt-2">
                Our chefs have received your order and begun fresh preparation.
              </p>
            </div>

            <div className="bg-[#11100F] border border-white/10 rounded-lg p-5 text-left space-y-3 text-sm">
              <div className="flex justify-between">
                <span className="text-[#B9ADA1]">Order Number</span>
                <span className="font-mono-tabular font-semibold text-[#E6BE7A]">{confirmedOrder.orderNumber}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-[#B9ADA1]">Order Type</span>
                <span className="capitalize text-[#F6EFE5]">{confirmedOrder.orderType}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-[#B9ADA1]">Payment Status</span>
                <span className="text-[#C69A55] font-medium">
                  {confirmedOrder.paymentStatus} ({confirmedOrder.paymentMethod.toUpperCase()})
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-[#B9ADA1]">Estimated Preparation</span>
                <span className="tabular-nums text-[#F6EFE5]">{confirmedOrder.estimatedPrepMinutes} mins</span>
              </div>
              <div className="flex justify-between pt-2 border-t border-white/10 font-semibold">
                <span className="text-[#F6EFE5]">Total Amount</span>
                <span className="tabular-nums text-[#E6BE7A]">${confirmedOrder.total.toFixed(2)}</span>
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-center gap-4 pt-2">
              <Link
                href={`/track-order?code=${confirmedOrder.orderNumber}`}
                className="inline-flex items-center gap-2 px-6 py-3 rounded-md bg-[#C69A55] hover:bg-[#E6BE7A] text-[#11100F] text-xs font-bold uppercase tracking-[0.14em]"
              >
                Track Live Status
                <ArrowRight className="w-4 h-4" />
              </Link>
              <Link
                href="/menu"
                className="px-6 py-3 rounded-md border border-[#C69A55]/40 text-[#F6EFE5] text-xs font-semibold uppercase tracking-[0.14em]"
              >
                Back to Menu
              </Link>
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (items.length === 0) {
    return (
      <div className="pt-32 pb-20 max-w-xl mx-auto px-4 text-center min-h-screen">
        <h1 className="font-display text-3xl font-bold text-[#F6EFE5] mb-3">Nothing in Checkout</h1>
        <p className="text-sm text-[#B9ADA1] mb-6">Add signature dishes from our menu before proceeding to checkout.</p>
        <Link
          href="/menu"
          className="inline-flex items-center gap-2 px-6 py-3 rounded-md bg-[#C69A55] text-[#11100F] text-xs font-bold uppercase tracking-wider"
        >
          Explore Menu
        </Link>
      </div>
    );
  }

  return (
    <div className="pt-28 pb-20 bg-[#11100F] min-h-screen">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="text-center mb-10">
          <p className="text-xs font-semibold tracking-[0.22em] uppercase text-[#C69A55] mb-2">SECURE ORDERING</p>
          <h1 className="font-display text-4xl font-bold text-[#FFFFFF] mb-4">Checkout</h1>
          <OrnamentDivider color="burgundy" align="center" />
        </div>

        {!user && (
          <div className="mb-8 bg-[#1B1715] border border-[#C69A55]/25 rounded-xl p-4 sm:p-5 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
            <p className="text-sm text-[#B9ADA1]">
              Sign in with Google to save your order history and delivery addresses, or continue seamlessly as a guest.
            </p>
            <button
              type="button"
              onClick={signInWithGoogle}
              className="px-4 py-2 rounded-md border border-[#C69A55] text-[#E6BE7A] hover:bg-[#C69A55] hover:text-[#11100F] text-xs font-semibold uppercase tracking-wider whitespace-nowrap transition-colors"
            >
              Sign In With Google
            </button>
          </div>
        )}

        <form onSubmit={handlePlaceOrder} className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          <div className="lg:col-span-7 space-y-6">
            {/* Order Type */}
            <div className="bg-[#1B1715] border border-[#C69A55]/20 rounded-xl p-6">
              <h2 className="font-display text-xl font-semibold text-[#F6EFE5] mb-4">1. Order Fulfillment</h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <button
                  type="button"
                  onClick={() => setOrderType('delivery')}
                  className={`flex items-center gap-3 p-4 rounded-lg border text-left transition-colors ${
                    orderType === 'delivery'
                      ? 'border-[#C69A55] bg-[#C69A55]/15 text-[#F6EFE5]'
                      : 'border-white/10 bg-[#211C19] text-[#B9ADA1]'
                  }`}
                >
                  <Truck className="w-5 h-5 text-[#C69A55] shrink-0" />
                  <div>
                    <p className="text-sm font-semibold text-[#F6EFE5]">Home Delivery</p>
                    <p className="text-xs text-[#B9ADA1]">Delivered hot to your door</p>
                  </div>
                </button>
                <button
                  type="button"
                  onClick={() => setOrderType('pickup')}
                  className={`flex items-center gap-3 p-4 rounded-lg border text-left transition-colors ${
                    orderType === 'pickup'
                      ? 'border-[#C69A55] bg-[#C69A55]/15 text-[#F6EFE5]'
                      : 'border-white/10 bg-[#211C19] text-[#B9ADA1]'
                  }`}
                >
                  <Store className="w-5 h-5 text-[#C69A55] shrink-0" />
                  <div>
                    <p className="text-sm font-semibold text-[#F6EFE5]">Takeaway / Pickup</p>
                    <p className="text-xs text-[#B9ADA1]">Zero delivery fee · Ready in ~20m</p>
                  </div>
                </button>
              </div>
            </div>

            {/* Customer Details */}
            <div className="bg-[#1B1715] border border-[#C69A55]/20 rounded-xl p-6 space-y-4">
              <h2 className="font-display text-xl font-semibold text-[#F6EFE5]">2. Guest Details</h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs uppercase tracking-wider text-[#B9ADA1] mb-1.5">Full Name *</label>
                  <input
                    type="text"
                    required
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    placeholder="Aria Rahman"
                    className="w-full bg-[#11100F] border border-white/15 rounded-md px-3.5 py-2.5 text-sm text-[#F6EFE5] focus:outline-none focus:border-[#C69A55]"
                  />
                </div>
                <div>
                  <label className="block text-xs uppercase tracking-wider text-[#B9ADA1] mb-1.5">Phone Number *</label>
                  <input
                    type="tel"
                    required
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="+880 1711-000000"
                    className="w-full bg-[#11100F] border border-white/15 rounded-md px-3.5 py-2.5 text-sm text-[#F6EFE5] focus:outline-none focus:border-[#C69A55]"
                  />
                </div>
              </div>
              <div>
                <label className="block text-xs uppercase tracking-wider text-[#B9ADA1] mb-1.5">Email Address *</label>
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="guest@example.com"
                  className="w-full bg-[#11100F] border border-white/15 rounded-md px-3.5 py-2.5 text-sm text-[#F6EFE5] focus:outline-none focus:border-[#C69A55]"
                />
              </div>

              {orderType === 'delivery' && (
                <div className="pt-2 space-y-4 border-t border-white/10">
                  {profile?.addresses && profile.addresses.length > 0 && (
                    <div className="flex flex-wrap gap-2">
                      {profile.addresses.map((addr) => (
                        <button
                          key={addr.id}
                          type="button"
                          onClick={() => {
                            setStreet(addr.street);
                            setCity(addr.city);
                            if (addr.instructions) setInstructions(addr.instructions);
                          }}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded border border-[#C69A55]/35 text-xs text-[#E6BE7A] hover:bg-[#C69A55]/15"
                        >
                          <MapPin className="w-3 h-3" />
                          Use {addr.label}
                        </button>
                      ))}
                    </div>
                  )}

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                    <div className="sm:col-span-2">
                      <label className="block text-xs uppercase tracking-wider text-[#B9ADA1] mb-1.5">
                        Delivery Street Address *
                      </label>
                      <input
                        type="text"
                        required
                        value={street}
                        onChange={(e) => setStreet(e.target.value)}
                        placeholder="House 14, Road 71, Gulshan-2"
                        className="w-full bg-[#11100F] border border-white/15 rounded-md px-3.5 py-2.5 text-sm text-[#F6EFE5] focus:outline-none focus:border-[#C69A55]"
                      />
                    </div>
                    <div>
                      <label className="block text-xs uppercase tracking-wider text-[#B9ADA1] mb-1.5">City *</label>
                      <input
                        type="text"
                        required
                        value={city}
                        onChange={(e) => setCity(e.target.value)}
                        className="w-full bg-[#11100F] border border-white/15 rounded-md px-3.5 py-2.5 text-sm text-[#F6EFE5] focus:outline-none focus:border-[#C69A55]"
                      />
                    </div>
                  </div>
                  <div>
                    <label className="block text-xs uppercase tracking-wider text-[#B9ADA1] mb-1.5">
                      Delivery Instructions
                    </label>
                    <input
                      type="text"
                      value={instructions}
                      onChange={(e) => setInstructions(e.target.value)}
                      placeholder="Gate code, floor number, call upon arrival..."
                      className="w-full bg-[#11100F] border border-white/15 rounded-md px-3.5 py-2.5 text-sm text-[#F6EFE5] focus:outline-none focus:border-[#C69A55]"
                    />
                  </div>
                </div>
              )}
            </div>

            {/* Payment Method */}
            <div className="bg-[#1B1715] border border-[#C69A55]/20 rounded-xl p-6 space-y-4">
              <h2 className="font-display text-xl font-semibold text-[#F6EFE5]">3. Payment Method</h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {orderType === 'delivery' ? (
                  <button
                    type="button"
                    onClick={() => setPaymentMethod('cod')}
                    className={`p-3.5 rounded-lg border text-left transition-colors ${
                      paymentMethod === 'cod'
                        ? 'border-[#C69A55] bg-[#C69A55]/15'
                        : 'border-white/10 bg-[#211C19]'
                    }`}
                  >
                    <p className="text-sm font-semibold text-[#F6EFE5]">Cash on Delivery</p>
                    <p className="text-xs text-[#B9ADA1]">Pay our courier on arrival</p>
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => setPaymentMethod('pickup_cash')}
                    className={`p-3.5 rounded-lg border text-left transition-colors ${
                      paymentMethod === 'pickup_cash'
                        ? 'border-[#C69A55] bg-[#C69A55]/15'
                        : 'border-white/10 bg-[#211C19]'
                    }`}
                  >
                    <p className="text-sm font-semibold text-[#F6EFE5]">Cash on Pickup</p>
                    <p className="text-xs text-[#B9ADA1]">Pay at the restaurant host desk</p>
                  </button>
                )}

                <button
                  type="button"
                  onClick={() => setPaymentMethod('bkash')}
                  className={`p-3.5 rounded-lg border text-left transition-colors ${
                    paymentMethod === 'bkash'
                      ? 'border-[#C69A55] bg-[#C69A55]/15'
                      : 'border-white/10 bg-[#211C19]'
                  }`}
                >
                  <div className="flex items-center gap-2">
                    <Smartphone className="w-4 h-4 text-[#C69A55]" />
                    <p className="text-sm font-semibold text-[#F6EFE5]">bKash Mobile Wallet</p>
                  </div>
                  <p className="text-xs text-[#B9ADA1]">Instant Bangladesh wallet verification</p>
                </button>

                <button
                  type="button"
                  onClick={() => setPaymentMethod('sslcommerz')}
                  className={`p-3.5 rounded-lg border text-left transition-colors ${
                    paymentMethod === 'sslcommerz'
                      ? 'border-[#C69A55] bg-[#C69A55]/15'
                      : 'border-white/10 bg-[#211C19]'
                  }`}
                >
                  <div className="flex items-center gap-2">
                    <ShieldCheck className="w-4 h-4 text-[#C69A55]" />
                    <p className="text-sm font-semibold text-[#F6EFE5]">SSLCommerz Gateway</p>
                  </div>
                  <p className="text-xs text-[#B9ADA1]">Cards, Nagad, Rocket &amp; NetBanking</p>
                </button>

                <button
                  type="button"
                  onClick={() => setPaymentMethod('card')}
                  className={`p-3.5 rounded-lg border text-left transition-colors ${
                    paymentMethod === 'card'
                      ? 'border-[#C69A55] bg-[#C69A55]/15'
                      : 'border-white/10 bg-[#211C19]'
                  }`}
                >
                  <div className="flex items-center gap-2">
                    <CreditCard className="w-4 h-4 text-[#C69A55]" />
                    <p className="text-sm font-semibold text-[#F6EFE5]">International Card</p>
                  </div>
                  <p className="text-xs text-[#B9ADA1]">Visa, Mastercard &amp; Amex</p>
                </button>
              </div>

              {(paymentMethod === 'bkash' || paymentMethod === 'sslcommerz' || paymentMethod === 'card') && (
                <div className="p-4 rounded-lg bg-[#11100F] border border-[#C69A55]/30 space-y-2">
                  <div className="flex items-center justify-between text-xs text-[#E6BE7A]">
                    <span className="inline-flex items-center gap-1.5 font-semibold">
                      <Lock className="w-3.5 h-3.5" />
                      Server-Verified {paymentMethod.toUpperCase()} Authorization
                    </span>
                    <span className="tabular-nums font-semibold">${finalTotal.toFixed(2)}</span>
                  </div>
                  <input
                    type="text"
                    required
                    value={gatewayTrxId}
                    onChange={(e) => setGatewayTrxId(e.target.value)}
                    placeholder={`Enter ${paymentMethod.toUpperCase()} Transaction ID (e.g. TRX9042A)`}
                    className="w-full bg-[#1B1715] border border-white/15 rounded-md px-3.5 py-2.5 text-sm text-[#F6EFE5] placeholder-[#B9ADA1]/55 focus:outline-none focus:border-[#C69A55]"
                  />
                </div>
              )}
            </div>
          </div>

          {/* Right Column: Order Summary */}
          <aside className="lg:col-span-5 bg-[#1B1715] border border-[#C69A55]/25 rounded-xl p-6 space-y-5 lg:sticky lg:top-28">
            <h2 className="font-display text-2xl font-semibold text-[#F6EFE5]">Your Order</h2>
            <div className="space-y-3 max-h-72 overflow-y-auto pr-1">
              {items.map((item) => (
                <div key={item.cartItemId} className="flex items-center gap-3 pb-3 border-b border-white/10">
                  <DishImage src={item.image} alt={item.name} className="w-14 h-14 rounded object-cover shrink-0" />
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium text-[#F6EFE5] truncate">
                      {item.quantity} × {item.name}
                    </p>
                    {item.selectedVariation && (
                      <p className="text-xs text-[#C69A55] truncate">{item.selectedVariation.name}</p>
                    )}
                    {item.selectedCustomizations.length > 0 && (
                      <p className="text-[11px] text-[#B9ADA1] truncate">
                        {item.selectedCustomizations.map((c) => c.label).join(', ')}
                      </p>
                    )}
                  </div>
                  <span className="text-sm font-semibold text-[#E6BE7A] tabular-nums shrink-0">
                    ${(item.unitPrice * item.quantity).toFixed(2)}
                  </span>
                </div>
              ))}
            </div>

            <div className="space-y-2 text-sm">
              <div className="flex justify-between text-[#B9ADA1]">
                <span>Subtotal</span>
                <span className="tabular-nums text-[#F6EFE5]">${subtotal.toFixed(2)}</span>
              </div>
              <div className="flex justify-between text-[#B9ADA1]">
                <span>{orderType === 'pickup' ? 'Pickup Fee' : 'Delivery Fee'}</span>
                <span className="tabular-nums text-[#F6EFE5]">
                  {effectiveDeliveryFee === 0 ? 'Complimentary' : `$${effectiveDeliveryFee.toFixed(2)}`}
                </span>
              </div>
              {discount > 0 && (
                <div className="flex justify-between text-[#C69A55]">
                  <span>Discount ({appliedCoupon?.code})</span>
                  <span className="tabular-nums">-${discount.toFixed(2)}</span>
                </div>
              )}
              <div className="flex justify-between text-lg font-bold text-[#FFFFFF] pt-3 border-t border-white/10">
                <span>Total Due</span>
                <span className="text-[#E6BE7A] tabular-nums">${finalTotal.toFixed(2)}</span>
              </div>
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="w-full inline-flex items-center justify-center gap-2 py-4 rounded-md bg-[#C69A55] hover:bg-[#E6BE7A] text-[#11100F] text-xs font-bold uppercase tracking-[0.15em] transition-colors disabled:opacity-50"
            >
              {submitting ? 'Verifying & Placing Order...' : `Confirm Order · $${finalTotal.toFixed(2)}`}
              <ArrowRight className="w-4 h-4" />
            </button>
          </aside>
        </form>
      </div>
    </div>
  );
}
