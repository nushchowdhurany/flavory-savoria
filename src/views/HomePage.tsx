'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import {
  ArrowRight,
  Award,
  Calendar,
  CheckCircle2,
  ChefHat,
  Clock,
  Play,
  Sparkles,
  Users,
  Utensils,
  UtensilsCrossed,
} from 'lucide-react';
import { validateReservationRequestAction } from '@/src/app/actions/restaurant';
import { DishImage } from '../components/DishImage';
import { OrnamentDivider } from '../components/OrnamentDivider';
import { ProductCard } from '../components/ProductCard';
import { QuickViewModal } from '../components/QuickViewModal';
import { useAuth } from '../context/AuthContext';
import { useStore } from '../context/StoreContext';
import { useToast } from '../context/ToastContext';
import { IMAGES } from '../data/seedData';
import {
  createReservationWithAvailabilityCheck,
  fetchReservationSlotsForDate,
} from '../services/firestoreService';
import type { Product, ReservationSlot } from '../types/restaurant';

const HERO_SLIDES = [
  {
    id: 'slide-steak',
    script: 'Welcome to Flavory Savoria',
    headlineTop: 'Good Food',
    headlineBottom: 'Good Mood',
    description:
      'Experience the perfect blend of taste, ambiance, and hospitality. Every dish is crafted with passion and served with love.',
    image: IMAGES.heroSteak,
    primaryCta: { label: 'EXPLORE MENU', to: '/menu' },
    secondaryCta: { label: 'OUR STORY', to: '/about' },
  },
  {
    id: 'slide-pasta',
    script: 'Artisanal Kitchen',
    headlineTop: 'Handmade Pasta',
    headlineBottom: 'Truffle & Tradition',
    description:
      'Freshly rolled egg tagliatelle, aged Parmigiano-Reggiano, and aromatic Umbrian black truffle prepared to order each evening.',
    image: IMAGES.heroPasta,
    primaryCta: { label: 'ORDER PASTA', to: '/menu?category=cat-pasta' },
    secondaryCta: { label: 'BOOK A TABLE', to: '/reservation' },
  },
  {
    id: 'slide-burger',
    script: 'Signature Grill',
    headlineTop: 'Dry-Aged Wagyu',
    headlineBottom: 'Oak-Fired Craft',
    description:
      'Succulent Wagyu beef seared over glowing embers, layered with cave-aged cheddar, caramelized onions, and warm brioche.',
    image: IMAGES.heroBurger,
    primaryCta: { label: 'EXPLORE GRILL', to: '/menu?category=cat-burgers' },
    secondaryCta: { label: 'VIEW SPECIALS', to: '/menu' },
  },
];

export function HomePage() {
  const { categories, products, settings } = useStore();
  const { user, profile } = useAuth();
  const { showToast } = useToast();

  const [activeSlide, setActiveSlide] = useState(0);
  const [quickViewProduct, setQuickViewProduct] = useState<Product | null>(null);

  // Reservation Banner State (populated on mount to guarantee zero SSR/client hydration drift)
  const [todayStr, setTodayStr] = useState('');
  const [resDate, setResDate] = useState('');
  const [resTime, setResTime] = useState(settings.availableTimeSlots[4] || '7:30 PM');
  const [resGuests, setResGuests] = useState(2);
  const [resName, setResName] = useState('');
  const [resPhone, setResPhone] = useState('');
  const [resEmail, setResEmail] = useState('');
  const [resRequests, setResRequests] = useState('');
  const [slotsMap, setSlotsMap] = useState<Record<string, ReservationSlot>>({});
  const [resSubmitting, setResSubmitting] = useState(false);
  const [confirmedReservationId, setConfirmedReservationId] = useState<string | null>(null);

  useEffect(() => {
    const today = new Date().toISOString().slice(0, 10);
    setTodayStr(today);
    setResDate((prev) => prev || today);
  }, []);

  useEffect(() => {
    const timer = setInterval(() => {
      setActiveSlide((prev) => (prev + 1) % HERO_SLIDES.length);
    }, 6500);
    return () => clearInterval(timer);
  }, []);

  useEffect(() => {
    if (profile) {
      if (!resName) setResName(profile.name || '');
      if (!resEmail) setResEmail(profile.email || '');
      if (!resPhone && profile.phone) setResPhone(profile.phone);
    }
  }, [profile, resEmail, resName, resPhone]);

  useEffect(() => {
    if (!resDate) return;
    let mounted = true;
    fetchReservationSlotsForDate(resDate)
      .then((map) => {
        if (mounted) setSlotsMap(map);
      })
      .catch(() => {});
    return () => {
      mounted = false;
    };
  }, [resDate]);

  const homeCategories = categories
    .filter((c) => ['cat-pizza', 'cat-burgers', 'cat-pasta', 'cat-salads', 'cat-desserts', 'cat-drinks'].includes(c.id))
    .slice(0, 6);

  const signatureDishes = products.filter((p) => p.featured).slice(0, 6);

  const handleQuickReservation = async (e: React.FormEvent) => {
    e.preventDefault();
    const check = await validateReservationRequestAction({
      date: resDate,
      timeSlot: resTime,
      guestCount: resGuests,
      customerName: resName,
      phone: resPhone,
      email: resEmail,
      specialRequests: resRequests,
    });
    if (!check.ok || !check.data) {
      showToast('Reservation Details', check.error || 'Please verify your reservation details.', 'error');
      return;
    }

    setResSubmitting(true);
    try {
      const created = await createReservationWithAvailabilityCheck(
        {
          userId: user?.uid || 'guest',
          customerName: resName,
          email: resEmail,
          phone: resPhone,
          reservationDate: resDate,
          reservationTime: resTime,
          guestCount: resGuests,
          specialRequests: resRequests,
        },
        settings.tableCapacityPerSlot
      );
      setConfirmedReservationId(created.id);
      showToast('Table Request Received', `Reservation ${created.id} saved for ${resDate} at ${resTime}.`);
      const refreshed = await fetchReservationSlotsForDate(resDate);
      setSlotsMap(refreshed);
    } catch (error) {
      showToast(
        'Reservation Unavailable',
        error instanceof Error ? error.message : 'Unable to book this time slot.',
        'error'
      );
    } finally {
      setResSubmitting(false);
    }
  };

  const slide = HERO_SLIDES[activeSlide];

  return (
    <div className="bg-[#11100F] text-[#F6EFE5]">
      {/* A. CINEMATIC HERO CAROUSEL */}
      <section className="relative min-h-[640px] lg:min-h-[760px] flex items-center overflow-hidden">
        <div className="absolute inset-0">
          {HERO_SLIDES.map((s, idx) => (
            <div
              key={s.id}
              aria-hidden={idx !== activeSlide}
              className={`absolute inset-0 transition-all duration-700 ease-out ${
                idx === activeSlide ? 'opacity-100 scale-100 z-0' : 'opacity-0 scale-105 pointer-events-none'
              }`}
            >
              <DishImage src={s.image} alt={s.headlineTop} eager={idx === 0} className="w-full h-full object-cover" />
              <div className="absolute inset-0 bg-gradient-to-r from-[#11100F]/95 via-[#11100F]/70 to-[#11100F]/30" />
              <div className="absolute inset-0 bg-gradient-to-t from-[#11100F] via-transparent to-[#11100F]/50" />
            </div>
          ))}
        </div>

        <div className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-28 pb-20 w-full">
          <div key={slide.id} className="max-w-xl">
            <p className="font-script text-3xl sm:text-4xl text-[#C69A55] mb-3">{slide.script}</p>
            <h1 className="font-display text-4xl sm:text-6xl lg:text-[68px] font-bold leading-[1.06] tracking-tight text-[#FFFFFF] mb-5">
              {slide.headlineTop}
              <br />
              {slide.headlineBottom}
            </h1>
            <p className="text-base sm:text-lg text-[#F6EFE5]/85 leading-relaxed mb-8 max-w-md">
              {slide.description}
            </p>

            <div className="flex flex-wrap items-center gap-4">
              <Link
                href={slide.primaryCta.to}
                className="inline-flex items-center gap-2.5 px-7 py-3.5 rounded-md bg-[#C69A55] hover:bg-[#E6BE7A] text-[#11100F] text-xs font-bold uppercase tracking-[0.14em] transition-colors whitespace-nowrap"
              >
                {slide.primaryCta.label}
                <Utensils className="w-4 h-4" />
              </Link>
              <Link
                href={slide.secondaryCta.to}
                className="inline-flex items-center gap-2.5 px-7 py-3.5 rounded-md border border-[#C69A55]/70 hover:border-[#E6BE7A] bg-[#11100F]/60 hover:bg-[#1B1715] text-[#F6EFE5] text-xs font-semibold uppercase tracking-[0.14em] transition-colors whitespace-nowrap"
              >
                {slide.secondaryCta.label}
                <span className="w-5 h-5 rounded-full border border-[#C69A55] flex items-center justify-center">
                  <Play className="w-2.5 h-2.5 fill-[#C69A55] text-[#C69A55] ml-0.5" />
                </span>
              </Link>
            </div>
          </div>

          {/* 3 Slide Indicators */}
          <div className="mt-12 flex items-center justify-center gap-2.5">
            {HERO_SLIDES.map((s, idx) => (
              <button
                key={s.id}
                type="button"
                onClick={() => setActiveSlide(idx)}
                aria-label={`Go to slide ${idx + 1}: ${s.headlineTop}`}
                className={`h-2 rounded-full transition-all ${
                  idx === activeSlide
                    ? 'w-7 bg-[#C69A55]'
                    : 'w-2.5 bg-[#F6EFE5]/35 hover:bg-[#C69A55]/70'
                }`}
              />
            ))}
          </div>
        </div>
      </section>

      {/* B. RESTAURANT BENEFITS SECTION */}
      <section className="bg-[#161311] border-y border-white/5">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 divide-y sm:divide-y-0 sm:divide-x divide-white/10">
            {[
              {
                icon: UtensilsCrossed,
                title: 'DELICIOUS FOOD',
                desc: 'Fresh ingredients and expertly crafted dishes.',
              },
              {
                icon: ChefHat,
                title: 'EXPERT CHEFS',
                desc: 'Talented chefs with years of culinary experience.',
              },
              {
                icon: Sparkles,
                title: 'COZY AMBIENCE',
                desc: 'A perfect place for family, friends, and celebrations.',
              },
              {
                icon: Award,
                title: 'QUALITY SERVICE',
                desc: 'We ensure the best experience for every guest.',
              },
            ].map((benefit) => {
              const Icon = benefit.icon;
              return (
                <div key={benefit.title} className="px-6 py-5 text-center flex flex-col items-center">
                  <div className="w-12 h-12 rounded-full border border-[#C69A55]/35 flex items-center justify-center text-[#C69A55] mb-4">
                    <Icon className="w-5 h-5" />
                  </div>
                  <h3 className="text-xs font-semibold tracking-[0.18em] uppercase text-[#F6EFE5] mb-2">
                    {benefit.title}
                  </h3>
                  <p className="text-xs sm:text-sm text-[#B9ADA1] leading-relaxed max-w-[210px]">{benefit.desc}</p>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* C. ABOUT US EDITORIAL SECTION */}
      <section className="py-20 bg-[#1B1715]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-stretch">
            <div className="lg:col-span-5 flex flex-col justify-center">
              <div className="flex items-center gap-3 mb-4">
                <span className="text-xs font-semibold tracking-[0.2em] uppercase text-[#C69A55]">OUR STORY</span>
                <span className="h-[1px] w-12 bg-[#C69A55]/60" />
              </div>

              <h2 className="font-display text-3xl sm:text-4xl lg:text-[42px] font-bold leading-[1.15] text-[#FFFFFF] mb-4">
                A Passion For Flavor
                <br />
                A Love For People
              </h2>

              <OrnamentDivider color="burgundy" align="left" className="mb-6" />

              <p className="text-sm sm:text-base text-[#B9ADA1] leading-relaxed mb-8">
                At Flavory Savoria, we believe that great food brings people together. Our journey started with a simple idea —
                to serve extraordinary dishes made from the finest seasonal ingredients in a warm, candlelit atmosphere.
              </p>

              <div>
                <Link
                  href="/about"
                  className="inline-flex items-center gap-2.5 px-6 py-3.5 rounded-md bg-[#650F26] hover:bg-[#7D1531] text-[#F6EFE5] text-xs font-semibold uppercase tracking-[0.14em] transition-colors"
                >
                  READ MORE ABOUT US
                  <ArrowRight className="w-4 h-4" />
                </Link>
              </div>
            </div>

            <div className="lg:col-span-7">
              <div className="relative h-full min-h-[340px] lg:min-h-[420px] rounded-xl overflow-hidden border border-[#C69A55]/20 shadow-2xl">
                <DishImage
                  src={IMAGES.aboutPasta}
                  alt="Overhead view of artisanal pasta with heirloom tomatoes, basil, and aged parmesan"
                  className="w-full h-full object-cover"
                />
                <div className="absolute inset-0 bg-gradient-to-r from-[#1B1715]/30 via-transparent to-transparent" />
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* D. EXPLORE OUR MENU CATEGORIES (6 CIRCULAR CARDS) */}
      <section className="py-20 bg-[#11100F]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-12">
            <p className="text-xs font-semibold tracking-[0.22em] uppercase text-[#C69A55] mb-2">EXPLORE OUR MENU</p>
            <h2 className="font-display text-3xl sm:text-4xl font-bold text-[#FFFFFF] mb-4">
              Our Delicious Categories
            </h2>
            <OrnamentDivider color="burgundy" align="center" />
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-6 sm:gap-8">
            {homeCategories.map((cat) => (
              <Link
                key={cat.id}
                href={`/menu?category=${cat.id}`}
                className="group flex flex-col items-center text-center transition-transform duration-300 hover:-translate-y-1.5"
              >
                <div className="relative w-32 h-32 sm:w-36 sm:h-36 rounded-full p-1.5 border border-[#C69A55]/45 group-hover:border-[#E6BE7A] transition-colors mb-4">
                  <div className="w-full h-full rounded-full overflow-hidden bg-[#1B1715]">
                    <DishImage
                      src={cat.image}
                      alt={cat.name}
                      className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-110"
                    />
                  </div>
                </div>
                <h3 className="text-xs font-semibold tracking-[0.18em] uppercase text-[#F6EFE5] group-hover:text-[#C69A55] transition-colors">
                  {cat.name}
                </h3>
                <p className="text-xs text-[#B9ADA1] mt-1 tabular-nums">{cat.itemCount ?? 10} Items</p>
                <span className="mt-2 h-[1.5px] w-8 bg-[#650F26] group-hover:w-14 group-hover:bg-[#C69A55] transition-all duration-300" />
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* E. FEATURED / SIGNATURE DISHES (6 PRODUCT CARDS) */}
      <section className="py-20 bg-[#1B1715]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-12">
            <div>
              <p className="text-xs font-semibold tracking-[0.22em] uppercase text-[#C69A55] mb-2">CURATED SELECTIONS</p>
              <h2 className="font-display text-3xl sm:text-4xl font-bold text-[#FFFFFF]">Our Signature Dishes</h2>
            </div>
            <Link
              href="/menu"
              className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.16em] text-[#C69A55] hover:text-[#E6BE7A] transition-colors"
            >
              VIEW FULL MENU
              <ArrowRight className="w-4 h-4" />
            </Link>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 sm:gap-8">
            {signatureDishes.map((product) => (
              <ProductCard key={product.id} product={product} onQuickView={setQuickViewProduct} />
            ))}
          </div>

          <div className="text-center mt-12">
            <Link
              href="/menu"
              className="inline-flex items-center gap-2.5 px-8 py-3.5 rounded-md border border-[#C69A55] text-[#E6BE7A] hover:bg-[#C69A55] hover:text-[#11100F] text-xs font-semibold uppercase tracking-[0.15em] transition-colors"
            >
              VIEW FULL MENU
              <ArrowRight className="w-4 h-4" />
            </Link>
          </div>
        </div>
      </section>

      {/* F. PROMOTIONAL FOOD BANNERS */}
      <section className="py-16 bg-[#11100F]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 grid grid-cols-1 lg:grid-cols-2 gap-8">
          {/* Banner 1: Steakhouse Specials */}
          <div className="relative min-h-[320px] rounded-xl overflow-hidden border border-[#C69A55]/25 group">
            <DishImage
              src={IMAGES.doubleSteakPlatter}
              alt="Steakhouse Specials char-grilled prime cuts"
              className="absolute inset-0 w-full h-full object-cover transition-transform duration-700 group-hover:scale-105"
            />
            <div className="absolute inset-0 bg-gradient-to-r from-[#11100F]/95 via-[#11100F]/75 to-transparent" />
            <div className="relative z-10 p-8 sm:p-10 h-full flex flex-col justify-center max-w-md">
              <p className="text-xs font-semibold tracking-[0.2em] uppercase text-[#C69A55] mb-2">DRY-AGED RESERVE</p>
              <h3 className="font-display text-3xl font-bold text-[#FFFFFF] mb-3">Steakhouse Specials</h3>
              <p className="text-sm text-[#B9ADA1] leading-relaxed mb-6">
                28-day dry-aged USDA Prime ribeye and filet mignon seared over white oak embers with compound truffle butter.
              </p>
              <div>
                <Link
                  href="/menu?category=cat-steak"
                  className="inline-flex items-center gap-2 px-6 py-3 rounded-md bg-[#C69A55] hover:bg-[#E6BE7A] text-[#11100F] text-xs font-bold uppercase tracking-[0.14em] transition-colors"
                >
                  EXPLORE STEAKS
                  <ArrowRight className="w-4 h-4" />
                </Link>
              </div>
            </div>
          </div>

          {/* Banner 2: Made With Love, Served Fresh */}
          <div className="relative min-h-[320px] rounded-xl overflow-hidden border border-[#C69A55]/25 group">
            <DishImage
              src={IMAGES.heroPasta}
              alt="Handmade truffle tagliatelle pasta"
              className="absolute inset-0 w-full h-full object-cover transition-transform duration-700 group-hover:scale-105"
            />
            <div className="absolute inset-0 bg-gradient-to-r from-[#11100F]/95 via-[#11100F]/75 to-transparent" />
            <div className="relative z-10 p-8 sm:p-10 h-full flex flex-col justify-center max-w-md">
              <p className="text-xs font-semibold tracking-[0.2em] uppercase text-[#C69A55] mb-2">ARTISANAL KITCHEN</p>
              <h3 className="font-display text-3xl font-bold text-[#FFFFFF] mb-3">Made With Love, Served Fresh</h3>
              <p className="text-sm text-[#B9ADA1] leading-relaxed mb-6">
                Hand-cut ribbons of egg pasta finished with authentic Parmigiano-Reggiano, San Marzano sauces, and shaved truffle.
              </p>
              <div>
                <Link
                  href="/menu?category=cat-pasta"
                  className="inline-flex items-center gap-2 px-6 py-3 rounded-md bg-[#650F26] hover:bg-[#7E1633] border border-[#C69A55]/40 text-[#F6EFE5] text-xs font-bold uppercase tracking-[0.14em] transition-colors"
                >
                  EXPLORE PASTA
                  <ArrowRight className="w-4 h-4" />
                </Link>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* F2. ABOUT US EXPERIENCE SHOWCASE */}
      <section className="relative py-20 bg-[#0D0C0B] overflow-hidden border-t border-white/5">
        <div className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-14 items-center">
            <div className="lg:col-span-7">
              <div className="relative rounded-2xl overflow-hidden aspect-[4/3] min-h-[340px] sm:min-h-[420px] lg:min-h-[480px] bg-[#1B1715] shadow-2xl border border-[#C69A55]/15">
                <DishImage
                  src={IMAGES.luxuryInterior}
                  alt="Grand luxury dining room interior with warm chandeliers and candlelit tables at Flavory Savoria"
                  className="w-full h-full object-cover"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-black/30 via-transparent to-black/10" />
              </div>
            </div>

            <div className="lg:col-span-5 flex flex-col justify-center">
              <p className="text-xs sm:text-sm font-semibold tracking-[0.16em] uppercase text-[#EA7822] mb-3">
                ABOUT US
              </p>

              <h2 className="font-display text-3xl sm:text-4xl lg:text-[42px] font-bold leading-[1.16] text-[#FFFFFF] mb-5 text-balance">
                A Place Where
                <br />
                Good Food &amp; Good Times
                <br />
                Come Together
              </h2>

              <p className="text-sm sm:text-base text-[#D6CEC5] leading-relaxed mb-8 max-w-xl">
                At <span className="text-[#EA7822] font-medium">Flavory Savoria</span>, we believe that every meal is an
                experience. From our cozy ambiance to our delicious dishes, we&apos;re here to make your moments
                memorable.
              </p>

              <div className="flex flex-wrap items-center justify-between gap-6 max-w-xl">
                <Link
                  href="/about"
                  className="inline-flex items-center gap-2.5 px-7 py-3.5 rounded-full bg-[#EA7822] hover:bg-[#F58B38] text-[#FFFFFF] text-xs sm:text-sm font-bold uppercase tracking-[0.12em] transition-colors whitespace-nowrap shrink-0"
                >
                  LEARN MORE
                  <ArrowRight className="w-4 h-4" />
                </Link>

                <div className="inline-flex items-start gap-1.5 select-none">
                  <span className="font-script text-3xl sm:text-4xl text-[#EA7822] leading-none">
                    Flavory Savoria
                  </span>
                  <svg
                    aria-hidden="true"
                    viewBox="0 0 28 26"
                    className="w-5 h-5 text-[#EA7822] -mt-1 shrink-0"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="1.6"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  >
                    <path d="M14 23.5C14 23.5 2.5 16 2.5 8.5C2.5 4.8 5.4 2 8.9 2C11.1 2 13 3.2 14 5C15 3.2 16.9 2 19.1 2C22.6 2 25.5 4.8 25.5 8.5C25.5 16 14 23.5 14 23.5Z" />
                  </svg>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* G. DEEP BURGUNDY RESERVATION SECTION */}
      <section className="py-16 bg-[#650F26] border-y border-[#C69A55]/30">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
            <div className="lg:col-span-4">
              <p className="font-script text-3xl text-[#E6BE7A] mb-2">Book Your Table</p>
              <h2 className="font-display text-3xl sm:text-4xl font-bold text-[#FFFFFF] mb-3">Make A Reservation</h2>
              <p className="text-sm text-[#F6EFE5]/85 leading-relaxed">
                Reserve your dining table in advance for romantic candlelit dinners, family celebrations, or executive evenings.
              </p>
            </div>

            <div className="lg:col-span-8">
              {confirmedReservationId ? (
                <div className="bg-[#11100F]/85 border border-[#C69A55]/50 rounded-xl p-6 sm:p-8 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
                  <div className="flex items-start gap-3.5">
                    <CheckCircle2 className="w-7 h-7 text-[#C69A55] shrink-0 mt-0.5" />
                    <div>
                      <h3 className="font-display text-xl font-semibold text-[#F6EFE5]">Reservation Confirmed</h3>
                      <p className="text-sm text-[#B9ADA1] mt-1">
                        Booking reference <strong className="text-[#E6BE7A] font-mono-tabular">{confirmedReservationId}</strong> for{' '}
                        {resGuests} guests on {resDate} at {resTime}.
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => setConfirmedReservationId(null)}
                    className="px-5 py-2.5 rounded-md bg-[#C69A55] text-[#11100F] text-xs font-semibold uppercase tracking-wider shrink-0"
                  >
                    Book Another
                  </button>
                </div>
              ) : (
                <form onSubmit={handleQuickReservation} className="space-y-3">
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    <label className="block bg-[#4A0A1B]/90 border border-white/20 rounded-md px-3.5 py-2.5">
                      <span className="flex items-center justify-between text-[10px] uppercase tracking-[0.14em] text-[#E6BE7A] mb-1">
                        Date <Calendar className="w-3.5 h-3.5" />
                      </span>
                      <input
                        type="date"
                        min={todayStr || undefined}
                        value={resDate}
                        onChange={(e) => setResDate(e.target.value)}
                        required
                        className="w-full bg-transparent text-sm text-[#FFFFFF] focus:outline-none [color-scheme:dark]"
                      />
                    </label>

                    <label className="block bg-[#4A0A1B]/90 border border-white/20 rounded-md px-3.5 py-2.5">
                      <span className="flex items-center justify-between text-[10px] uppercase tracking-[0.14em] text-[#E6BE7A] mb-1">
                        Time <Clock className="w-3.5 h-3.5" />
                      </span>
                      <select
                        value={resTime}
                        onChange={(e) => setResTime(e.target.value)}
                        className="w-full bg-[#4A0A1B] text-sm text-[#FFFFFF] focus:outline-none"
                      >
                        {settings.availableTimeSlots.map((slot) => {
                          const info = slotsMap[slot];
                          const remaining = info ? info.maxCapacity - info.bookedGuests : settings.tableCapacityPerSlot;
                          const unavailable = info?.blocked || remaining < resGuests;
                          return (
                            <option key={slot} value={slot} disabled={unavailable}>
                              {slot} {unavailable ? '(Full)' : `(${remaining} seats)`}
                            </option>
                          );
                        })}
                      </select>
                    </label>

                    <label className="block bg-[#4A0A1B]/90 border border-white/20 rounded-md px-3.5 py-2.5">
                      <span className="flex items-center justify-between text-[10px] uppercase tracking-[0.14em] text-[#E6BE7A] mb-1">
                        People <Users className="w-3.5 h-3.5" />
                      </span>
                      <select
                        value={resGuests}
                        onChange={(e) => setResGuests(Number(e.target.value))}
                        className="w-full bg-[#4A0A1B] text-sm text-[#FFFFFF] focus:outline-none"
                      >
                        {[1, 2, 3, 4, 5, 6, 8, 10, 12].map((n) => (
                          <option key={n} value={n}>
                            {n} {n === 1 ? 'Person' : 'People'}
                          </option>
                        ))}
                      </select>
                    </label>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    <input
                      type="text"
                      value={resName}
                      onChange={(e) => setResName(e.target.value)}
                      placeholder="Full Name *"
                      required
                      className="bg-[#4A0A1B]/90 border border-white/20 rounded-md px-3.5 py-2.5 text-sm text-[#FFFFFF] placeholder-[#F6EFE5]/60 focus:outline-none focus:border-[#E6BE7A]"
                    />
                    <input
                      type="tel"
                      value={resPhone}
                      onChange={(e) => setResPhone(e.target.value)}
                      placeholder="Phone Number *"
                      required
                      className="bg-[#4A0A1B]/90 border border-white/20 rounded-md px-3.5 py-2.5 text-sm text-[#FFFFFF] placeholder-[#F6EFE5]/60 focus:outline-none focus:border-[#E6BE7A]"
                    />
                    <input
                      type="email"
                      value={resEmail}
                      onChange={(e) => setResEmail(e.target.value)}
                      placeholder="Email Address *"
                      required
                      className="bg-[#4A0A1B]/90 border border-white/20 rounded-md px-3.5 py-2.5 text-sm text-[#FFFFFF] placeholder-[#F6EFE5]/60 focus:outline-none focus:border-[#E6BE7A]"
                    />
                  </div>

                  <div className="flex flex-col sm:flex-row gap-3">
                    <input
                      type="text"
                      value={resRequests}
                      onChange={(e) => setResRequests(e.target.value)}
                      placeholder="Special requests (anniversary, window booth, allergies...)"
                      className="flex-1 bg-[#4A0A1B]/90 border border-white/20 rounded-md px-3.5 py-2.5 text-sm text-[#FFFFFF] placeholder-[#F6EFE5]/60 focus:outline-none focus:border-[#E6BE7A]"
                    />
                    <button
                      type="submit"
                      disabled={resSubmitting}
                      className="inline-flex items-center justify-center gap-2 px-7 py-3 rounded-md bg-[#C69A55] hover:bg-[#E6BE7A] text-[#11100F] text-xs font-bold uppercase tracking-[0.14em] whitespace-nowrap shrink-0 transition-colors disabled:opacity-60"
                    >
                      {resSubmitting ? 'BOOKING...' : 'FIND A TABLE'}
                      <ArrowRight className="w-4 h-4" />
                    </button>
                  </div>
                </form>
              )}
            </div>
          </div>
        </div>
      </section>

      <QuickViewModal product={quickViewProduct} onClose={() => setQuickViewProduct(null)} />
    </div>
  );
}
