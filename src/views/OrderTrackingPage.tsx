'use client';

import React, { useEffect, useState } from 'react';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import { CheckCircle2, ChefHat, Clock, PackageCheck, Search, Truck, XCircle } from 'lucide-react';
import { OrnamentDivider } from '../components/OrnamentDivider';
import { useAuth } from '../context/AuthContext';
import { lookupOrderTracking, subscribeCustomerOrders } from '../services/firestoreService';
import { OrderStatus, type Order, type OrderTracking } from '../types/restaurant';

const DELIVERY_STEPS = [
  OrderStatus.ORDER_PLACED,
  OrderStatus.CONFIRMED,
  OrderStatus.PREPARING,
  OrderStatus.OUT_FOR_DELIVERY,
  OrderStatus.DELIVERED,
];

const PICKUP_STEPS = [
  OrderStatus.ORDER_PLACED,
  OrderStatus.CONFIRMED,
  OrderStatus.PREPARING,
  OrderStatus.READY_FOR_PICKUP,
  OrderStatus.DELIVERED,
];

export function OrderTrackingPage() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const pathname = usePathname() || '/track-order';
  const { user } = useAuth();

  const [code, setCode] = useState(searchParams.get('code') || '');
  const [tracking, setTracking] = useState<OrderTracking | null>(null);
  const [recentOrders, setRecentOrders] = useState<Order[]>([]);
  const [searching, setSearching] = useState(false);
  const [notFound, setNotFound] = useState(false);

  const performLookup = async (orderNum: string) => {
    if (!orderNum.trim()) return;
    setSearching(true);
    setNotFound(false);
    try {
      const result = await lookupOrderTracking(orderNum);
      if (result) {
        setTracking(result);
      } else {
        setTracking(null);
        setNotFound(true);
      }
    } catch {
      setNotFound(true);
    } finally {
      setSearching(false);
    }
  };

  useEffect(() => {
    const paramCode = searchParams.get('code');
    if (paramCode) {
      setCode(paramCode);
      performLookup(paramCode);
    }
  }, [searchParams]);

  useEffect(() => {
    if (!user) return;
    const unsub = subscribeCustomerOrders(user.uid, (orders) => {
      setRecentOrders(orders);
      if (!searchParams.get('code') && orders.length > 0 && !tracking) {
        const latest = orders[0];
        setCode(latest.orderNumber);
        setTracking({
          orderNumber: latest.orderNumber,
          orderStatus: latest.orderStatus,
          orderType: latest.orderType,
          estimatedPrepMinutes: latest.estimatedPrepMinutes ?? 30,
          itemCount: latest.items.reduce((s, i) => s + i.quantity, 0),
          total: latest.total,
        });
      }
    });
    return () => unsub();
  }, [user, searchParams, tracking]);

  const updateOrderQuery = (orderCode: string) => {
    router.replace(`${pathname}?code=${encodeURIComponent(orderCode)}`, { scroll: false });
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!code.trim()) return;
    const upper = code.trim().toUpperCase();
    updateOrderQuery(upper);
    performLookup(upper);
  };

  const steps = tracking?.orderType === 'pickup' ? PICKUP_STEPS : DELIVERY_STEPS;
  const activeStepIndex = tracking ? steps.indexOf(tracking.orderStatus) : -1;

  return (
    <div className="pt-28 pb-20 bg-[#11100F] min-h-screen">
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="text-center mb-10">
          <p className="text-xs font-semibold tracking-[0.22em] uppercase text-[#C69A55] mb-2">LIVE KITCHEN STATUS</p>
          <h1 className="font-display text-4xl font-bold text-[#FFFFFF] mb-4">Track Your Order</h1>
          <OrnamentDivider color="burgundy" align="center" />
        </div>

        <form onSubmit={handleSubmit} className="bg-[#1B1715] border border-[#C69A55]/25 rounded-xl p-5 mb-8 flex flex-col sm:flex-row gap-3">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-[#C69A55] absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={code}
              onChange={(e) => setCode(e.target.value.toUpperCase())}
              placeholder="Enter Order Number (e.g. AUR-123456-ABC)"
              className="w-full bg-[#11100F] border border-white/15 rounded-md pl-10 pr-4 py-3 text-sm font-mono-tabular text-[#F6EFE5] placeholder-[#B9ADA1]/55 focus:outline-none focus:border-[#C69A55]"
            />
          </div>
          <button
            type="submit"
            disabled={searching}
            className="px-7 py-3 rounded-md bg-[#C69A55] hover:bg-[#E6BE7A] text-[#11100F] text-xs font-bold uppercase tracking-[0.14em] transition-colors"
          >
            {searching ? 'Checking...' : 'Track Order'}
          </button>
        </form>

        {user && recentOrders.length > 0 && (
          <div className="mb-8">
            <p className="text-xs uppercase tracking-wider text-[#B9ADA1] mb-2.5">Your Recent Orders</p>
            <div className="flex flex-wrap gap-2">
              {recentOrders.slice(0, 5).map((ord) => (
                <button
                  key={ord.id}
                  type="button"
                  onClick={() => {
                    setCode(ord.orderNumber);
                    updateOrderQuery(ord.orderNumber);
                  }}
                  className={`px-3.5 py-1.5 rounded-md border text-xs font-mono-tabular transition-colors ${
                    tracking?.orderNumber === ord.orderNumber
                      ? 'border-[#C69A55] bg-[#C69A55]/15 text-[#E6BE7A]'
                      : 'border-white/15 bg-[#1B1715] text-[#B9ADA1] hover:text-[#F6EFE5]'
                  }`}
                >
                  {ord.orderNumber} · {ord.orderStatus}
                </button>
              ))}
            </div>
          </div>
        )}

        {notFound && (
          <div className="bg-[#1B1715] border border-white/15 rounded-xl p-8 text-center">
            <p className="text-base text-[#F6EFE5] font-medium mb-1">Order Not Found</p>
            <p className="text-sm text-[#B9ADA1]">Please double-check your order reference number and try again.</p>
          </div>
        )}

        {tracking && (
          <div className="bg-[#1B1715] border border-[#C69A55]/30 rounded-xl p-6 sm:p-8 space-y-8">
            <div className="flex flex-wrap items-center justify-between gap-4 pb-6 border-b border-white/10">
              <div>
                <p className="text-xs uppercase tracking-[0.16em] text-[#C69A55]">Order Reference</p>
                <h2 className="font-mono-tabular text-2xl font-bold text-[#FFFFFF] mt-1">{tracking.orderNumber}</h2>
              </div>
              <div className="flex items-center gap-6 text-sm">
                <div>
                  <p className="text-xs text-[#B9ADA1]">Status</p>
                  <p className="font-semibold text-[#E6BE7A]">{tracking.orderStatus}</p>
                </div>
                <div>
                  <p className="text-xs text-[#B9ADA1]">Est. Time</p>
                  <p className="font-semibold tabular-nums text-[#F6EFE5]">{tracking.estimatedPrepMinutes} mins</p>
                </div>
                <div>
                  <p className="text-xs text-[#B9ADA1]">Total</p>
                  <p className="font-semibold tabular-nums text-[#E6BE7A]">${tracking.total.toFixed(2)}</p>
                </div>
              </div>
            </div>

            {tracking.orderStatus === OrderStatus.CANCELLED ? (
              <div className="flex items-center gap-3 p-4 rounded-lg bg-[#650F26]/40 border border-[#650F26] text-[#F6EFE5]">
                <XCircle className="w-6 h-6 text-[#E57373] shrink-0" />
                <div>
                  <p className="font-semibold text-sm">Order Cancelled</p>
                  <p className="text-xs text-[#B9ADA1]">This order has been cancelled. Contact our desk for assistance.</p>
                </div>
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-5 gap-4">
                {steps.map((step, idx) => {
                  const completed = activeStepIndex >= idx;
                  const current = activeStepIndex === idx;
                  const Icons = [Clock, CheckCircle2, ChefHat, tracking.orderType === 'pickup' ? PackageCheck : Truck, CheckCircle2];
                  const Icon = Icons[idx] || CheckCircle2;
                  return (
                    <div
                      key={step}
                      className={`p-4 rounded-lg border transition-colors ${
                        current
                          ? 'border-[#C69A55] bg-[#C69A55]/15'
                          : completed
                            ? 'border-[#C69A55]/40 bg-[#211C19]'
                            : 'border-white/10 bg-[#11100F] opacity-50'
                      }`}
                    >
                      <Icon className={`w-5 h-5 mb-2.5 ${completed ? 'text-[#C69A55]' : 'text-[#B9ADA1]'}`} />
                      <p className="text-xs font-semibold text-[#F6EFE5]">{step}</p>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
