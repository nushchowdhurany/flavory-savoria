'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { AnimatePresence, motion } from 'motion/react';
import { Heart, Menu, Search, ShoppingBag, User, X } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useCart } from '../context/CartContext';
import { useStore } from '../context/StoreContext';
import { DishImage } from './DishImage';

const PRIMARY_LINKS = [
  { href: '/', label: 'Home' },
  { href: '/about', label: 'About Us' },
  { href: '/menu', label: 'Menu' },
  { href: '/reservation', label: 'Reservation' },
  { href: '/contact', label: 'Contact Us' },
];

export function Navbar() {
  const [scrolled, setScrolled] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');

  const { totalCount, setDrawerOpen } = useCart();
  const { wishlist, user, isAdmin } = useAuth();
  const { products } = useStore();
  const pathname = usePathname() || '/';
  const router = useRouter();

  const isHome = pathname === '/';

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 36);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => {
    setMobileOpen(false);
    setSearchOpen(false);
  }, [pathname]);

  const searchResults = searchQuery.trim()
    ? products
        .filter(
          (p) =>
            p.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
            p.categoryName.toLowerCase().includes(searchQuery.toLowerCase())
        )
        .slice(0, 5)
    : [];

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (searchQuery.trim()) {
      router.push(`/menu?q=${encodeURIComponent(searchQuery.trim())}`);
      setSearchOpen(false);
    }
  };

  const isRouteActive = (href: string) => {
    if (href === '/') return pathname === '/';
    return pathname === href || pathname.startsWith(`${href}/`);
  };

  return (
    <>
      <header
        className={`fixed top-0 inset-x-0 z-40 transition-all duration-300 ${
          scrolled || !isHome
            ? 'bg-[#11100F]/95 backdrop-blur-md border-b border-[#C69A55]/15 py-3.5 shadow-lg'
            : 'bg-gradient-to-b from-[#11100F]/85 via-[#11100F]/45 to-transparent py-5'
        }`}
      >
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex items-center justify-between gap-4 lg:gap-8">
          {/* Brand Zone */}
          <Link
            href="/"
            className="flex items-center gap-2.5 whitespace-nowrap shrink-0 group focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C69A55] rounded"
          >
            <svg
              width="30"
              height="30"
              viewBox="0 0 36 36"
              fill="none"
              xmlns="http://www.w3.org/2000/svg"
              className="text-[#C69A55] transition-transform duration-300 group-hover:scale-105"
              aria-hidden="true"
            >
              <path
                d="M11 26V21.5C7.8 20.4 6 17.7 6 14.8C6 11.4 8.7 8.8 12.1 8.8C13.1 6.5 15.4 5 18 5C20.6 5 22.9 6.5 23.9 8.8C27.3 8.8 30 11.4 30 14.8C30 17.7 28.2 20.4 25 21.5V26H11Z"
                stroke="currentColor"
                strokeWidth="1.6"
                strokeLinejoin="round"
              />
              <path d="M10.5 29.5H25.5" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
              <path d="M15 21.5V26M21 21.5V26" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" />
            </svg>
            <span className="font-display text-base sm:text-lg lg:text-xl tracking-[0.16em] font-semibold text-[#F6EFE5] whitespace-nowrap shrink-0">
              FLAVORY SAVORIA
            </span>
          </Link>

          {/* Center Navigation */}
          <nav className="hidden lg:flex items-center gap-8" aria-label="Primary Navigation">
            {PRIMARY_LINKS.map((item) => {
              const active = isRouteActive(item.href);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={`relative py-1 text-xs tracking-[0.14em] uppercase font-medium whitespace-nowrap shrink-0 transition-colors ${
                    active ? 'text-[#C69A55]' : 'text-[#F6EFE5]/90 hover:text-[#E6BE7A]'
                  }`}
                >
                  {item.label}
                  {active && <span className="absolute left-0 right-0 -bottom-1 h-[1.5px] bg-[#C69A55]" />}
                </Link>
              );
            })}
          </nav>

          {/* Right Action Controls */}
          <div className="flex items-center gap-2 sm:gap-3.5 shrink-0">
            <button
              type="button"
              onClick={() => setSearchOpen((v) => !v)}
              className="p-2 text-[#F6EFE5]/85 hover:text-[#C69A55] transition-colors rounded-full"
              aria-label="Search menu dishes"
            >
              <Search className="w-4 h-4 sm:w-[18px] sm:h-[18px]" />
            </button>

            <Link
              href="/account?tab=wishlist"
              className="relative p-2 text-[#F6EFE5]/85 hover:text-[#C69A55] transition-colors rounded-full hidden sm:inline-flex"
              aria-label="Saved wishlist"
            >
              <Heart className="w-[18px] h-[18px]" />
              {wishlist.length > 0 && (
                <span className="absolute top-1 right-0.5 w-4 h-4 rounded-full bg-[#650F26] text-[#F6EFE5] text-[10px] font-semibold flex items-center justify-center tabular-nums">
                  {wishlist.length}
                </span>
              )}
            </Link>

            <Link
              href="/account"
              className="p-2 text-[#F6EFE5]/85 hover:text-[#C69A55] transition-colors rounded-full hidden sm:inline-flex"
              aria-label={user ? 'My account' : 'Sign in'}
            >
              <User className="w-[18px] h-[18px]" />
            </Link>

            <button
              type="button"
              onClick={() => setDrawerOpen(true)}
              className="relative p-2 text-[#F6EFE5]/85 hover:text-[#C69A55] transition-colors rounded-full"
              aria-label="Open shopping cart"
            >
              <ShoppingBag className="w-4 h-4 sm:w-[18px] sm:h-[18px]" />
              {totalCount > 0 && (
                <span className="absolute top-0.5 right-0 min-w-[18px] h-[18px] px-1 rounded-full bg-[#C69A55] text-[#11100F] text-[10px] font-bold flex items-center justify-center tabular-nums">
                  {totalCount}
                </span>
              )}
            </button>

            <Link
              href="/reservation"
              className="hidden md:inline-flex items-center justify-center px-5 py-2.5 rounded-md bg-[#C69A55] hover:bg-[#E6BE7A] text-[#11100F] text-xs font-semibold tracking-[0.12em] uppercase whitespace-nowrap shrink-0 transition-colors"
            >
              BOOK A TABLE
            </Link>

            <button
              type="button"
              onClick={() => setMobileOpen((v) => !v)}
              className="lg:hidden p-2 text-[#F6EFE5] hover:text-[#C69A55] transition-colors"
              aria-label="Toggle mobile menu"
            >
              {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          </div>
        </div>

        {/* Search Overlay Bar */}
        <AnimatePresence>
          {searchOpen && (
            <motion.div
              initial={{ opacity: 0, y: -8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              transition={{ duration: 0.18 }}
              className="border-t border-[#C69A55]/15 bg-[#1B1715]/98 backdrop-blur-md"
            >
              <div className="max-w-3xl mx-auto px-4 py-4">
                <form onSubmit={handleSearchSubmit} className="flex items-center gap-3">
                  <Search className="w-4 h-4 text-[#C69A55] shrink-0" />
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Search steaks, pasta, wood-fired pizza, cocktails..."
                    autoFocus
                    className="w-full bg-transparent text-sm text-[#F6EFE5] placeholder-[#B9ADA1]/60 focus:outline-none"
                  />
                  <button
                    type="submit"
                    className="px-4 py-1.5 rounded bg-[#C69A55] text-[#11100F] text-xs font-semibold uppercase tracking-wider shrink-0"
                  >
                    Search
                  </button>
                  <button
                    type="button"
                    onClick={() => setSearchOpen(false)}
                    className="p-1 text-[#B9ADA1] hover:text-[#F6EFE5]"
                    aria-label="Close search"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </form>
                {searchResults.length > 0 && (
                  <div className="mt-3 pt-3 border-t border-[#C69A55]/15 grid grid-cols-1 sm:grid-cols-2 gap-2">
                    {searchResults.map((item) => (
                      <Link
                        key={item.id}
                        href={`/menu/${item.slug}`}
                        className="flex items-center gap-3 p-2 rounded-lg hover:bg-[#211C19] transition-colors"
                      >
                        <DishImage
                          src={item.images[0]}
                          alt={item.name}
                          className="w-11 h-11 rounded object-cover shrink-0"
                        />
                        <div className="min-w-0 flex-1">
                          <p className="text-sm font-medium text-[#F6EFE5] truncate">{item.name}</p>
                          <p className="text-xs text-[#B9ADA1] tabular-nums">
                            {item.categoryName} · ${(item.discountPrice || item.price).toFixed(2)}
                          </p>
                        </div>
                      </Link>
                    ))}
                  </div>
                )}
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </header>

      {/* Mobile Navigation Drawer */}
      <AnimatePresence>
        {mobileOpen && (
          <motion.div
            initial={{ opacity: 0, x: '100%' }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: '100%' }}
            transition={{ duration: 0.25 }}
            className="fixed inset-0 z-50 bg-[#11100F] lg:hidden flex flex-col p-6 overflow-y-auto"
          >
            <div className="flex items-center justify-between pb-6 border-b border-[#C69A55]/20">
              <span className="font-display text-xl tracking-[0.16em] text-[#F6EFE5] whitespace-nowrap">
                FLAVORY SAVORIA
              </span>
              <button
                type="button"
                onClick={() => setMobileOpen(false)}
                className="p-2 text-[#B9ADA1] hover:text-[#F6EFE5]"
                aria-label="Close menu"
              >
                <X className="w-6 h-6" />
              </button>
            </div>
            <div className="flex flex-col gap-4 py-8 text-base">
              <Link href="/" className="py-2 text-[#F6EFE5] hover:text-[#C69A55] border-b border-white/5">
                Home
              </Link>
              <Link href="/about" className="py-2 text-[#F6EFE5] hover:text-[#C69A55] border-b border-white/5">
                About Us
              </Link>
              <Link href="/menu" className="py-2 text-[#F6EFE5] hover:text-[#C69A55] border-b border-white/5">
                Menu
              </Link>
              <Link href="/reservation" className="py-2 text-[#F6EFE5] hover:text-[#C69A55] border-b border-white/5">
                Reservation
              </Link>
              <Link href="/track-order" className="py-2 text-[#F6EFE5] hover:text-[#C69A55] border-b border-white/5">
                Order Tracking
              </Link>
              <Link href="/account" className="py-2 text-[#F6EFE5] hover:text-[#C69A55] border-b border-white/5">
                Customer Account
              </Link>
              <Link href="/cart" className="py-2 text-[#F6EFE5] hover:text-[#C69A55] border-b border-white/5">
                Shopping Cart ({totalCount})
              </Link>
              <Link href="/contact" className="py-2 text-[#F6EFE5] hover:text-[#C69A55] border-b border-white/5">
                Contact Us
              </Link>
              {isAdmin && (
                <Link href="/admin" className="py-2 text-[#C69A55] font-medium border-b border-white/5">
                  Admin Dashboard
                </Link>
              )}
            </div>
            <div className="mt-auto pt-4">
              <Link
                href="/reservation"
                className="block w-full text-center py-3.5 rounded-md bg-[#C69A55] text-[#11100F] text-xs font-semibold uppercase tracking-[0.14em]"
              >
                BOOK A TABLE
              </Link>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
