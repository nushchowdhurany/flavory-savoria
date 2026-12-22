'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import {
  Calendar,
  Heart,
  LogIn,
  LogOut,
  MapPin,
  Package,
  Plus,
  Shield,
  Trash2,
  User as UserIcon,
} from 'lucide-react';
import { OrnamentDivider } from '../components/OrnamentDivider';
import { ProductCard } from '../components/ProductCard';
import { useAuth } from '../context/AuthContext';
import { useStore } from '../context/StoreContext';
import { useToast } from '../context/ToastContext';
import { subscribeCustomerOrders, subscribeCustomerReservations } from '../services/firestoreService';
import type { Order, Reservation, SavedAddress } from '../types/restaurant';

export function AccountPage() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const pathname = usePathname() || '/account';
  const initialTab = (searchParams.get('tab') as 'orders' | 'reservations' | 'wishlist' | 'addresses' | 'profile') || 'orders';

  const { user, profile, isAdmin, wishlist, signInWithGoogle, logout, updateProfileData } = useAuth();
  const { products } = useStore();
  const { showToast } = useToast();

  const [tab, setTab] = useState(initialTab);
  const [orders, setOrders] = useState<Order[]>([]);
  const [reservations, setReservations] = useState<Reservation[]>([]);

  const [nameInput, setNameInput] = useState('');
  const [phoneInput, setPhoneInput] = useState('');
  const [newAddrLabel, setNewAddrLabel] = useState('Home');
  const [newAddrStreet, setNewAddrStreet] = useState('');
  const [newAddrCity, setNewAddrCity] = useState('Dhaka');
  const [savingProfile, setSavingProfile] = useState(false);

  useEffect(() => {
    const t = searchParams.get('tab');
    if (t && ['orders', 'reservations', 'wishlist', 'addresses', 'profile'].includes(t)) {
      setTab(t as typeof tab);
    }
  }, [searchParams]);

  useEffect(() => {
    if (profile) {
      setNameInput(profile.name || '');
      setPhoneInput(profile.phone || '');
    }
  }, [profile]);

  useEffect(() => {
    if (!user) {
      setOrders([]);
      setReservations([]);
      return;
    }
    const unsubOrders = subscribeCustomerOrders(user.uid, setOrders);
    const unsubRes = subscribeCustomerReservations(user.uid, setReservations);
    return () => {
      unsubOrders();
      unsubRes();
    };
  }, [user]);

  const savedProducts = products.filter((p) => wishlist.includes(p.id));

  const switchTab = (next: typeof tab) => {
    setTab(next);
    router.replace(`${pathname}?tab=${next}`, { scroll: false });
  };

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;
    setSavingProfile(true);
    try {
      await updateProfileData({
        name: nameInput,
        phone: phoneInput,
        addresses: profile?.addresses || [],
      });
      showToast('Profile Updated', 'Your customer details have been saved.');
    } catch {
      showToast('Update Failed', 'Could not save profile changes.', 'error');
    } finally {
      setSavingProfile(false);
    }
  };

  const handleAddAddress = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || !newAddrStreet.trim()) return;
    const nextAddress: SavedAddress = {
      id: `addr-${Date.now()}`,
      label: newAddrLabel.trim() || 'Home',
      street: newAddrStreet.trim(),
      city: newAddrCity.trim() || 'Dhaka',
    };
    const nextList = [...(profile?.addresses || []), nextAddress].slice(0, 5);
    try {
      await updateProfileData({
        name: profile?.name || user.displayName || 'Guest',
        phone: profile?.phone || '',
        addresses: nextList,
      });
      setNewAddrStreet('');
      showToast('Address Saved', `${nextAddress.label} added to your saved addresses.`);
    } catch {
      showToast('Error', 'Unable to save address.', 'error');
    }
  };

  const handleRemoveAddress = async (id: string) => {
    if (!user || !profile) return;
    const nextList = (profile.addresses || []).filter((a) => a.id !== id);
    await updateProfileData({
      name: profile.name,
      phone: profile.phone || '',
      addresses: nextList,
    });
    showToast('Address Removed', 'Delivery address deleted.', 'info');
  };

  return (
    <div className="pt-28 pb-20 bg-[#11100F] min-h-screen">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="text-center mb-10">
          <p className="text-xs font-semibold tracking-[0.22em] uppercase text-[#C69A55] mb-2">PERSONAL DINING PORTAL</p>
          <h1 className="font-display text-4xl font-bold text-[#FFFFFF] mb-4">Customer Account</h1>
          <OrnamentDivider color="burgundy" align="center" />
        </div>

        {!user ? (
          <div className="max-w-lg mx-auto bg-[#1B1715] border border-[#C69A55]/25 rounded-xl p-8 sm:p-10 text-center space-y-5">
            <div className="w-16 h-16 rounded-full bg-[#211C19] border border-[#C69A55]/30 flex items-center justify-center mx-auto">
              <UserIcon className="w-7 h-7 text-[#C69A55]" />
            </div>
            <h2 className="font-display text-2xl font-semibold text-[#F6EFE5]">Sign In To Your Flavory Savoria Table</h2>
            <p className="text-sm text-[#B9ADA1] leading-relaxed">
              Access your live order history, saved delivery addresses, table reservations, and synced wishlist.
            </p>
            <button
              type="button"
              onClick={signInWithGoogle}
              className="inline-flex items-center gap-2.5 px-7 py-3.5 rounded-md bg-[#C69A55] hover:bg-[#E6BE7A] text-[#11100F] text-xs font-bold uppercase tracking-[0.14em] transition-colors"
            >
              <LogIn className="w-4 h-4" />
              Continue With Google
            </button>
          </div>
        ) : (
          <div className="space-y-8">
            {/* Profile Summary Bar */}
            <div className="bg-[#1B1715] border border-[#C69A55]/25 rounded-xl p-6 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
              <div className="flex items-center gap-4">
                <div className="w-12 h-12 rounded-full bg-[#650F26] border border-[#C69A55]/40 flex items-center justify-center text-lg font-display font-bold text-[#E6BE7A]">
                  {(profile?.name || user.displayName || 'A')[0]}
                </div>
                <div>
                  <h2 className="font-display text-xl font-semibold text-[#F6EFE5]">
                    {profile?.name || user.displayName}
                  </h2>
                  <p className="text-xs text-[#B9ADA1]">
                    {user.email} · {isAdmin ? 'Administrator' : 'Member'}
                  </p>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-3">
                {isAdmin && (
                  <Link
                    href="/admin"
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-md bg-[#C69A55] text-[#11100F] text-xs font-bold uppercase tracking-wider"
                  >
                    <Shield className="w-3.5 h-3.5" />
                    Admin Dashboard
                  </Link>
                )}
                <button
                  type="button"
                  onClick={logout}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-md border border-white/15 text-[#B9ADA1] hover:text-[#F6EFE5] text-xs font-medium"
                >
                  <LogOut className="w-3.5 h-3.5" />
                  Sign Out
                </button>
              </div>
            </div>

            {/* Navigation Tabs */}
            <div className="flex items-center gap-2 overflow-x-auto pb-2 border-b border-white/10">
              {[
                { id: 'orders', label: `Orders (${orders.length})`, icon: Package },
                { id: 'reservations', label: `Reservations (${reservations.length})`, icon: Calendar },
                { id: 'wishlist', label: `Wishlist (${savedProducts.length})`, icon: Heart },
                { id: 'addresses', label: 'Saved Addresses', icon: MapPin },
                { id: 'profile', label: 'Profile Settings', icon: UserIcon },
              ].map((t) => {
                const Icon = t.icon;
                return (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => switchTab(t.id as typeof tab)}
                    className={`inline-flex items-center gap-2 px-4 py-2.5 rounded-md text-xs font-semibold uppercase tracking-wider whitespace-nowrap shrink-0 transition-colors ${
                      tab === t.id
                        ? 'bg-[#C69A55] text-[#11100F]'
                        : 'bg-[#1B1715] text-[#B9ADA1] hover:text-[#F6EFE5]'
                    }`}
                  >
                    <Icon className="w-3.5 h-3.5" />
                    {t.label}
                  </button>
                );
              })}
            </div>

            {/* Tab Contents */}
            {tab === 'orders' && (
              <div className="space-y-4">
                {orders.length === 0 ? (
                  <div className="bg-[#1B1715] border border-white/10 rounded-xl p-10 text-center">
                    <p className="text-base text-[#F6EFE5] mb-2">No Orders Yet</p>
                    <p className="text-sm text-[#B9ADA1] mb-5">Your online food orders and kitchen receipts will appear here.</p>
                    <Link href="/menu" className="px-5 py-2.5 rounded-md bg-[#C69A55] text-[#11100F] text-xs font-bold uppercase tracking-wider">
                      Browse Menu
                    </Link>
                  </div>
                ) : (
                  orders.map((ord) => (
                    <div key={ord.id} className="bg-[#1B1715] border border-[#C69A55]/20 rounded-xl p-6 space-y-4">
                      <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-white/10">
                        <div>
                          <span className="font-mono-tabular text-base font-bold text-[#E6BE7A]">{ord.orderNumber}</span>
                          <p className="text-xs text-[#B9ADA1] mt-0.5 capitalize">
                            {ord.orderType} · Payment: {ord.paymentStatus} ({ord.paymentMethod.toUpperCase()})
                          </p>
                        </div>
                        <div className="flex items-center gap-3">
                          <span className="text-xs font-semibold uppercase tracking-wider text-[#C69A55]">
                            {ord.orderStatus}
                          </span>
                          <Link
                            href={`/track-order?code=${ord.orderNumber}`}
                            className="px-3.5 py-1.5 rounded border border-[#C69A55]/40 text-xs text-[#F6EFE5] hover:border-[#C69A55]"
                          >
                            Track Live
                          </Link>
                        </div>
                      </div>
                      <div className="space-y-2 text-sm">
                        {ord.items.map((item, idx) => (
                          <div key={idx} className="flex justify-between text-[#B9ADA1]">
                            <span>
                              {item.quantity} × {item.name} {item.variationName ? `(${item.variationName})` : ''}
                            </span>
                            <span className="tabular-nums text-[#F6EFE5]">
                              ${(item.unitPrice * item.quantity).toFixed(2)}
                            </span>
                          </div>
                        ))}
                      </div>
                      <div className="pt-2 border-t border-white/10 flex justify-between font-semibold text-sm">
                        <span className="text-[#F6EFE5]">Order Total</span>
                        <span className="tabular-nums text-[#E6BE7A]">${ord.total.toFixed(2)}</span>
                      </div>
                    </div>
                  ))
                )}
              </div>
            )}

            {tab === 'reservations' && (
              <div className="space-y-4">
                {reservations.length === 0 ? (
                  <div className="bg-[#1B1715] border border-white/10 rounded-xl p-10 text-center">
                    <p className="text-base text-[#F6EFE5] mb-2">No Upcoming Reservations</p>
                    <Link href="/reservation" className="inline-block mt-2 px-5 py-2.5 rounded-md bg-[#C69A55] text-[#11100F] text-xs font-bold uppercase tracking-wider">
                      Book a Table
                    </Link>
                  </div>
                ) : (
                  reservations.map((res) => (
                    <div key={res.id} className="bg-[#1B1715] border border-[#C69A55]/20 rounded-xl p-6 flex flex-wrap items-center justify-between gap-4">
                      <div>
                        <p className="font-mono-tabular text-sm font-semibold text-[#E6BE7A]">{res.id}</p>
                        <p className="text-base font-medium text-[#F6EFE5] mt-1">
                          {res.reservationDate} at {res.reservationTime} · {res.guestCount} Guests
                        </p>
                        {res.specialRequests && (
                          <p className="text-xs text-[#B9ADA1] mt-1">Note: {res.specialRequests}</p>
                        )}
                      </div>
                      <div className="text-right">
                        <span className="text-xs font-semibold uppercase tracking-wider text-[#C69A55]">
                          {res.reservationStatus}
                        </span>
                        {res.tableNumber && (
                          <p className="text-xs text-[#B9ADA1] mt-1">Table {res.tableNumber}</p>
                        )}
                      </div>
                    </div>
                  ))
                )}
              </div>
            )}

            {tab === 'wishlist' && (
              <div>
                {savedProducts.length === 0 ? (
                  <div className="bg-[#1B1715] border border-white/10 rounded-xl p-10 text-center text-sm text-[#B9ADA1]">
                    Tap the heart icon on any dish to save favorites to your wishlist.
                  </div>
                ) : (
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                    {savedProducts.map((p) => (
                      <ProductCard key={p.id} product={p} />
                    ))}
                  </div>
                )}
              </div>
            )}

            {tab === 'addresses' && (
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
                <div className="space-y-4">
                  <h3 className="font-display text-xl font-semibold text-[#F6EFE5]">Saved Delivery Addresses</h3>
                  {(profile?.addresses || []).length === 0 ? (
                    <p className="text-sm text-[#B9ADA1]">No saved addresses yet.</p>
                  ) : (
                    (profile?.addresses || []).map((addr) => (
                      <div key={addr.id} className="bg-[#1B1715] border border-white/10 rounded-xl p-4 flex items-center justify-between gap-4">
                        <div>
                          <p className="text-sm font-semibold text-[#E6BE7A]">{addr.label}</p>
                          <p className="text-sm text-[#F6EFE5]">{addr.street}</p>
                          <p className="text-xs text-[#B9ADA1]">{addr.city}</p>
                        </div>
                        <button
                          type="button"
                          onClick={() => handleRemoveAddress(addr.id)}
                          className="p-2 text-[#B9ADA1] hover:text-[#E57373]"
                          aria-label="Delete address"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    ))
                  )}
                </div>

                <form onSubmit={handleAddAddress} className="bg-[#1B1715] border border-[#C69A55]/20 rounded-xl p-6 space-y-4">
                  <h3 className="font-display text-xl font-semibold text-[#F6EFE5]">Add New Address</h3>
                  <input
                    type="text"
                    value={newAddrLabel}
                    onChange={(e) => setNewAddrLabel(e.target.value)}
                    placeholder="Label (Home, Office...)"
                    className="w-full bg-[#11100F] border border-white/15 rounded-md px-3.5 py-2.5 text-sm text-[#F6EFE5]"
                  />
                  <input
                    type="text"
                    required
                    value={newAddrStreet}
                    onChange={(e) => setNewAddrStreet(e.target.value)}
                    placeholder="Street Address *"
                    className="w-full bg-[#11100F] border border-white/15 rounded-md px-3.5 py-2.5 text-sm text-[#F6EFE5]"
                  />
                  <input
                    type="text"
                    required
                    value={newAddrCity}
                    onChange={(e) => setNewAddrCity(e.target.value)}
                    placeholder="City *"
                    className="w-full bg-[#11100F] border border-white/15 rounded-md px-3.5 py-2.5 text-sm text-[#F6EFE5]"
                  />
                  <button
                    type="submit"
                    className="inline-flex items-center gap-2 px-5 py-2.5 rounded-md bg-[#C69A55] text-[#11100F] text-xs font-bold uppercase tracking-wider"
                  >
                    <Plus className="w-4 h-4" /> Save Address
                  </button>
                </form>
              </div>
            )}

            {tab === 'profile' && (
              <form onSubmit={handleSaveProfile} className="max-w-lg bg-[#1B1715] border border-[#C69A55]/20 rounded-xl p-6 space-y-4">
                <h3 className="font-display text-xl font-semibold text-[#F6EFE5]">Profile Settings</h3>
                <div>
                  <label className="block text-xs uppercase tracking-wider text-[#B9ADA1] mb-1.5">Full Name</label>
                  <input
                    type="text"
                    required
                    value={nameInput}
                    onChange={(e) => setNameInput(e.target.value)}
                    className="w-full bg-[#11100F] border border-white/15 rounded-md px-3.5 py-2.5 text-sm text-[#F6EFE5]"
                  />
                </div>
                <div>
                  <label className="block text-xs uppercase tracking-wider text-[#B9ADA1] mb-1.5">Phone Number</label>
                  <input
                    type="tel"
                    value={phoneInput}
                    onChange={(e) => setPhoneInput(e.target.value)}
                    placeholder="+880 1711-000000"
                    className="w-full bg-[#11100F] border border-white/15 rounded-md px-3.5 py-2.5 text-sm text-[#F6EFE5]"
                  />
                </div>
                <button
                  type="submit"
                  disabled={savingProfile}
                  className="px-6 py-2.5 rounded-md bg-[#C69A55] hover:bg-[#E6BE7A] text-[#11100F] text-xs font-bold uppercase tracking-wider"
                >
                  {savingProfile ? 'Saving...' : 'Save Changes'}
                </button>
              </form>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
