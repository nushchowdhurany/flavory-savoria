'use client';

import React, { useEffect, useState } from 'react';
import { Calendar, CheckCircle2, Clock, Users } from 'lucide-react';
import { validateReservationRequestAction } from '@/src/app/actions/restaurant';
import { DishImage } from '../components/DishImage';
import { useAuth } from '../context/AuthContext';
import { useStore } from '../context/StoreContext';
import { useToast } from '../context/ToastContext';
import { IMAGES } from '../data/seedData';
import { createReservationWithAvailabilityCheck, fetchReservationSlotsForDate } from '../services/firestoreService';
import type { Reservation, ReservationSlot } from '../types/restaurant';

export function ReservationPage() {
  const { settings } = useStore();
  const { user, profile } = useAuth();
  const { showToast } = useToast();

  const [todayStr, setTodayStr] = useState('');
  const [date, setDate] = useState('');
  const [timeSlot, setTimeSlot] = useState(settings.availableTimeSlots[4] || '7:30 PM');
  const [guestCount, setGuestCount] = useState(2);
  const [customerName, setCustomerName] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [specialRequests, setSpecialRequests] = useState('');
  const [slotsMap, setSlotsMap] = useState<Record<string, ReservationSlot>>({});
  const [loadingSlots, setLoadingSlots] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [confirmed, setConfirmed] = useState<Reservation | null>(null);

  useEffect(() => {
    const today = new Date().toISOString().slice(0, 10);
    setTodayStr(today);
    setDate((prev) => prev || today);
  }, []);

  useEffect(() => {
    if (profile) {
      if (!customerName) setCustomerName(profile.name || '');
      if (!email) setEmail(profile.email || '');
      if (!phone && profile.phone) setPhone(profile.phone);
    }
  }, [profile, customerName, email, phone]);

  useEffect(() => {
    if (!date) return;
    let mounted = true;
    setLoadingSlots(true);
    fetchReservationSlotsForDate(date)
      .then((map) => {
        if (mounted) setSlotsMap(map);
      })
      .finally(() => {
        if (mounted) setLoadingSlots(false);
      });
    return () => {
      mounted = false;
    };
  }, [date]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const check = await validateReservationRequestAction({
      date,
      timeSlot,
      guestCount,
      customerName,
      phone,
      email,
      specialRequests,
    });
    if (!check.ok || !check.data) {
      showToast('Reservation Details', check.error || 'Please check your reservation details.', 'error');
      return;
    }

    setSubmitting(true);
    try {
      const created = await createReservationWithAvailabilityCheck(
        {
          userId: user?.uid || 'guest',
          customerName,
          email,
          phone,
          reservationDate: date,
          reservationTime: timeSlot,
          guestCount,
          specialRequests,
        },
        settings.tableCapacityPerSlot
      );
      setConfirmed(created);
      showToast('Reservation Submitted', `Booked for ${date} at ${timeSlot}.`);
      const updated = await fetchReservationSlotsForDate(date);
      setSlotsMap(updated);
    } catch (error) {
      showToast(
        'Slot Unavailable',
        error instanceof Error ? error.message : 'Unable to book this table slot.',
        'error'
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="bg-[#11100F] min-h-screen pb-20">
      {/* Reservation Hero Banner */}
      <section className="relative min-h-[460px] sm:min-h-[540px] lg:min-h-[640px] flex items-center justify-center overflow-hidden">
        <div className="absolute inset-0">
          <DishImage
            src={IMAGES.reservationHeroGrand}
            alt="Flavory Savoria grand sunlit chandelier dining hall"
            eager
            className="w-full h-full object-cover brightness-110 contrast-[1.03]"
          />
          <div className="absolute inset-0 bg-gradient-to-b from-[#11100F]/45 via-[#11100F]/15 to-[#11100F]/90" />
        </div>
        <h1 className="relative z-10 font-display text-4xl sm:text-6xl lg:text-[64px] font-bold text-[#FFFFFF] tracking-tight text-center px-4 pt-12 drop-shadow-[0_4px_24px_rgba(0,0,0,0.8)]">
          Book Your Reservation
        </h1>
      </section>

      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 pt-10">

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-stretch">
          <div className="lg:col-span-5 bg-[#650F26] border border-[#C69A55]/30 rounded-xl overflow-hidden flex flex-col">
            <div className="h-64 relative">
              <DishImage src={IMAGES.reservationHero} alt="Flavory Savoria candlelit booth table" className="w-full h-full object-cover brightness-110" />
              <div className="absolute inset-0 bg-gradient-to-t from-[#650F26] via-transparent to-transparent" />
            </div>
            <div className="p-7 flex-1 flex flex-col justify-between space-y-6">
              <div>
                <h2 className="font-display text-2xl font-bold text-[#FFFFFF] mb-2">Evening Dining Hours</h2>
                <p className="text-sm text-[#F6EFE5]/85 leading-relaxed">{settings.openingHours}</p>
              </div>
              <div className="space-y-2 text-xs text-[#F6EFE5]/85 pt-4 border-t border-white/15">
                <p>
                  <strong className="text-[#E6BE7A]">Location:</strong> {settings.address}
                </p>
                <p>
                  <strong className="text-[#E6BE7A]">Concierge:</strong> {settings.phone}
                </p>
                <p>
                  <strong className="text-[#E6BE7A]">Dress Code:</strong> Smart Casual / Evening Attire
                </p>
              </div>
            </div>
          </div>

          <div className="lg:col-span-7 bg-[#1B1715] border border-[#C69A55]/25 rounded-xl p-6 sm:p-8">
            {confirmed ? (
              <div className="text-center py-8 space-y-5">
                <CheckCircle2 className="w-12 h-12 text-[#C69A55] mx-auto" />
                <h2 className="font-display text-3xl font-bold text-[#FFFFFF]">Table Request Recorded</h2>
                <p className="text-sm text-[#B9ADA1] max-w-md mx-auto">
                  Reference <span className="font-mono-tabular text-[#E6BE7A]">{confirmed.id}</span> is registered for{' '}
                  <strong>{confirmed.guestCount} guests</strong> on <strong>{confirmed.reservationDate}</strong> at{' '}
                  <strong>{confirmed.reservationTime}</strong>.
                </p>
                <button
                  type="button"
                  onClick={() => setConfirmed(null)}
                  className="px-6 py-3 rounded-md bg-[#C69A55] text-[#11100F] text-xs font-bold uppercase tracking-wider"
                >
                  Make Another Reservation
                </button>
              </div>
            ) : (
              <form onSubmit={handleSubmit} className="space-y-6">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="flex items-center gap-1.5 text-xs uppercase tracking-wider text-[#C69A55] mb-2">
                      <Calendar className="w-3.5 h-3.5" /> Select Date
                    </label>
                    <input
                      type="date"
                      min={todayStr || undefined}
                      value={date}
                      onChange={(e) => setDate(e.target.value)}
                      required
                      className="w-full bg-[#11100F] border border-white/15 rounded-md px-3.5 py-2.5 text-sm text-[#F6EFE5] [color-scheme:dark] focus:outline-none focus:border-[#C69A55]"
                    />
                  </div>
                  <div>
                    <label className="flex items-center gap-1.5 text-xs uppercase tracking-wider text-[#C69A55] mb-2">
                      <Users className="w-3.5 h-3.5" /> Party Size
                    </label>
                    <select
                      value={guestCount}
                      onChange={(e) => setGuestCount(Number(e.target.value))}
                      className="w-full bg-[#11100F] border border-white/15 rounded-md px-3.5 py-2.5 text-sm text-[#F6EFE5] focus:outline-none focus:border-[#C69A55]"
                    >
                      {[1, 2, 3, 4, 5, 6, 8, 10, 12, 16].map((n) => (
                        <option key={n} value={n}>
                          {n} {n === 1 ? 'Guest' : 'Guests'}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                {/* Live Seating Availability Grid */}
                <div>
                  <div className="flex items-center justify-between mb-2">
                    <label className="flex items-center gap-1.5 text-xs uppercase tracking-wider text-[#C69A55]">
                      <Clock className="w-3.5 h-3.5" /> Available Seating Times
                    </label>
                    {loadingSlots && <span className="text-[11px] text-[#B9ADA1]">Checking tables...</span>}
                  </div>
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                    {settings.availableTimeSlots.map((slot) => {
                      const info = slotsMap[slot];
                      const remaining = info ? info.maxCapacity - info.bookedGuests : settings.tableCapacityPerSlot;
                      const unavailable = Boolean(info?.blocked) || remaining < guestCount;
                      const active = timeSlot === slot && !unavailable;
                      return (
                        <button
                          key={slot}
                          type="button"
                          disabled={unavailable}
                          onClick={() => setTimeSlot(slot)}
                          className={`py-2.5 px-3 rounded-md border text-xs transition-colors ${
                            active
                              ? 'border-[#C69A55] bg-[#C69A55] text-[#11100F] font-bold'
                              : unavailable
                                ? 'border-white/5 bg-[#11100F]/50 text-[#B9ADA1]/40 line-through cursor-not-allowed'
                                : 'border-white/15 bg-[#11100F] text-[#F6EFE5] hover:border-[#C69A55]/60'
                          }`}
                        >
                          <span className="block">{slot}</span>
                          <span className="block text-[10px] opacity-80 tabular-nums">
                            {info?.blocked ? 'Closed' : remaining < guestCount ? 'Full' : `${remaining} left`}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <input
                    type="text"
                    required
                    value={customerName}
                    onChange={(e) => setCustomerName(e.target.value)}
                    placeholder="Full Name *"
                    className="bg-[#11100F] border border-white/15 rounded-md px-3.5 py-2.5 text-sm text-[#F6EFE5] focus:outline-none focus:border-[#C69A55]"
                  />
                  <input
                    type="tel"
                    required
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="Phone Number *"
                    className="bg-[#11100F] border border-white/15 rounded-md px-3.5 py-2.5 text-sm text-[#F6EFE5] focus:outline-none focus:border-[#C69A55]"
                  />
                </div>

                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="Email Address *"
                  className="w-full bg-[#11100F] border border-white/15 rounded-md px-3.5 py-2.5 text-sm text-[#F6EFE5] focus:outline-none focus:border-[#C69A55]"
                />

                <textarea
                  rows={3}
                  value={specialRequests}
                  onChange={(e) => setSpecialRequests(e.target.value)}
                  placeholder="Special occasion, dietary notes, or seating preference..."
                  className="w-full bg-[#11100F] border border-white/15 rounded-md px-3.5 py-2.5 text-sm text-[#F6EFE5] focus:outline-none focus:border-[#C69A55]"
                />

                <button
                  type="submit"
                  disabled={submitting}
                  className="w-full py-3.5 rounded-md bg-[#C69A55] hover:bg-[#E6BE7A] text-[#11100F] text-xs font-bold uppercase tracking-[0.15em] transition-colors disabled:opacity-50"
                >
                  {submitting ? 'Reserving Table...' : 'Confirm Table Reservation'}
                </button>
              </form>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
