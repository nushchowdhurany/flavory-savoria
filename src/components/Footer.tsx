'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { Clock, Facebook, Instagram, Mail, MapPin, Phone, Send, Twitter, Youtube } from 'lucide-react';
import { validateNewsletterAction } from '@/src/app/actions/restaurant';
import { useStore } from '../context/StoreContext';
import { useToast } from '../context/ToastContext';
import { subscribeNewsletter } from '../services/firestoreService';

export function Footer() {
  const { settings } = useStore();
  const { showToast } = useToast();
  const [email, setEmail] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [currentYear, setCurrentYear] = useState(2026);

  useEffect(() => {
    setCurrentYear(new Date().getFullYear());
  }, []);

  const handleSubscribe = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      const check = await validateNewsletterAction(email);
      if (!check.ok || !check.data) {
        showToast('Invalid Email', check.error || 'Please enter a valid email address.', 'error');
        return;
      }
      await subscribeNewsletter(check.data.email);
      setEmail('');
      showToast('Subscribed', 'Welcome to the Flavory Savoria culinary table.');
    } catch {
      showToast('Subscription Failed', 'Could not subscribe right now. Please try again.', 'error');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <footer className="bg-[#0C0B0A] border-t border-[#C69A55]/15 text-[#B9ADA1]">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 sm:py-20">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-12 gap-y-12 sm:gap-x-10 lg:gap-x-12">
          {/* Brand Column */}
          <div className="lg:col-span-4 space-y-6">
            <Link href="/" className="inline-flex items-center gap-3">
              <svg
                width="28"
                height="28"
                viewBox="0 0 36 36"
                fill="none"
                xmlns="http://www.w3.org/2000/svg"
                className="text-[#C69A55] shrink-0"
                aria-hidden="true"
              >
                <path
                  d="M11 26V21.5C7.8 20.4 6 17.7 6 14.8C6 11.4 8.7 8.8 12.1 8.8C13.1 6.5 15.4 5 18 5C20.6 5 22.9 6.5 23.9 8.8C27.3 8.8 30 11.4 30 14.8C30 17.7 28.2 20.4 25 21.5V26H11Z"
                  stroke="currentColor"
                  strokeWidth="1.6"
                />
                <path d="M10.5 29.5H25.5" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
              </svg>
              <span className="font-display text-lg sm:text-xl tracking-[0.15em] text-[#F6EFE5] font-semibold whitespace-nowrap">
                {settings.restaurantName.toUpperCase()}
              </span>
            </Link>

            <p className="text-sm leading-7 text-[#B9ADA1] max-w-sm">
              Good food, warm candlelight, unforgettable evenings. Artisanal wood-fired cuisine and prime dry-aged cuts crafted daily.
            </p>

            <div className="flex items-center gap-3.5 pt-1">
              <a
                href="https://facebook.com"
                target="_blank"
                rel="noreferrer"
                className="w-9 h-9 rounded-full border border-[#C69A55]/25 flex items-center justify-center text-[#B9ADA1] hover:text-[#C69A55] hover:border-[#C69A55] transition-colors"
                aria-label="Facebook"
              >
                <Facebook className="w-4 h-4" />
              </a>
              <a
                href="https://instagram.com"
                target="_blank"
                rel="noreferrer"
                className="w-9 h-9 rounded-full border border-[#C69A55]/25 flex items-center justify-center text-[#B9ADA1] hover:text-[#C69A55] hover:border-[#C69A55] transition-colors"
                aria-label="Instagram"
              >
                <Instagram className="w-4 h-4" />
              </a>
              <a
                href="https://twitter.com"
                target="_blank"
                rel="noreferrer"
                className="w-9 h-9 rounded-full border border-[#C69A55]/25 flex items-center justify-center text-[#B9ADA1] hover:text-[#C69A55] hover:border-[#C69A55] transition-colors"
                aria-label="Twitter"
              >
                <Twitter className="w-4 h-4" />
              </a>
              <a
                href="https://youtube.com"
                target="_blank"
                rel="noreferrer"
                className="w-9 h-9 rounded-full border border-[#C69A55]/25 flex items-center justify-center text-[#B9ADA1] hover:text-[#C69A55] hover:border-[#C69A55] transition-colors"
                aria-label="YouTube"
              >
                <Youtube className="w-4 h-4" />
              </a>
            </div>
          </div>

          {/* Quick Links */}
          <div className="lg:col-span-2">
            <h3 className="text-xs font-semibold tracking-[0.2em] uppercase text-[#F6EFE5] mb-6">Quick Links</h3>
            <ul className="space-y-3.5 text-sm leading-relaxed">
              <li>
                <Link href="/" className="inline-block hover:text-[#C69A55] transition-colors">
                  Home
                </Link>
              </li>
              <li>
                <Link href="/about" className="inline-block hover:text-[#C69A55] transition-colors">
                  About Us
                </Link>
              </li>
              <li>
                <Link href="/menu" className="inline-block hover:text-[#C69A55] transition-colors">
                  Menu
                </Link>
              </li>
              <li>
                <Link href="/reservation" className="inline-block hover:text-[#C69A55] transition-colors">
                  Reservation
                </Link>
              </li>
              <li>
                <Link href="/track-order" className="inline-block hover:text-[#C69A55] transition-colors">
                  Order Tracking
                </Link>
              </li>
              <li>
                <Link href="/account" className="inline-block hover:text-[#C69A55] transition-colors">
                  My Account
                </Link>
              </li>
              <li>
                <Link href="/contact" className="inline-block hover:text-[#C69A55] transition-colors">
                  Contact Us
                </Link>
              </li>
            </ul>
          </div>

          {/* Our Menu */}
          <div className="lg:col-span-2">
            <h3 className="text-xs font-semibold tracking-[0.2em] uppercase text-[#F6EFE5] mb-6">Our Menu</h3>
            <ul className="space-y-3.5 text-sm leading-relaxed">
              <li>
                <Link href="/menu?category=cat-starters" className="inline-block hover:text-[#C69A55] transition-colors">
                  Starters &amp; Sharing
                </Link>
              </li>
              <li>
                <Link href="/menu?category=cat-steak" className="inline-block hover:text-[#C69A55] transition-colors">
                  Steakhouse Cuts
                </Link>
              </li>
              <li>
                <Link href="/menu?category=cat-pasta" className="inline-block hover:text-[#C69A55] transition-colors">
                  Artisanal Pasta
                </Link>
              </li>
              <li>
                <Link href="/menu?category=cat-pizza" className="inline-block hover:text-[#C69A55] transition-colors">
                  Wood-Fired Pizza
                </Link>
              </li>
              <li>
                <Link href="/menu?category=cat-desserts" className="inline-block hover:text-[#C69A55] transition-colors">
                  Desserts
                </Link>
              </li>
              <li>
                <Link href="/menu?category=cat-drinks" className="inline-block hover:text-[#C69A55] transition-colors">
                  Drinks &amp; Elixirs
                </Link>
              </li>
            </ul>
          </div>

          {/* Contact & Newsletter */}
          <div className="lg:col-span-4">
            <h3 className="text-xs font-semibold tracking-[0.2em] uppercase text-[#F6EFE5] mb-6">Contact Us</h3>
            <ul className="space-y-4 text-sm leading-relaxed mb-7">
              <li className="flex items-start gap-3.5">
                <MapPin className="w-4 h-4 text-[#C69A55] shrink-0 mt-1" />
                <span>{settings.address}</span>
              </li>
              <li className="flex items-center gap-3.5">
                <Phone className="w-4 h-4 text-[#C69A55] shrink-0" />
                <span className="tabular-nums">{settings.phone}</span>
              </li>
              <li className="flex items-center gap-3.5">
                <Mail className="w-4 h-4 text-[#C69A55] shrink-0" />
                <span>{settings.email}</span>
              </li>
              <li className="flex items-start gap-3.5">
                <Clock className="w-4 h-4 text-[#C69A55] shrink-0 mt-1" />
                <span>{settings.openingHours}</span>
              </li>
            </ul>

            <form
              onSubmit={handleSubscribe}
              className="flex items-center bg-[#1B1715] border border-[#C69A55]/25 rounded-md overflow-hidden"
            >
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="Enter your email"
                aria-label="Newsletter email"
                className="flex-1 bg-transparent px-4 py-3 text-sm text-[#F6EFE5] placeholder-[#B9ADA1]/60 focus:outline-none min-w-0"
              />
              <button
                type="submit"
                disabled={submitting}
                className="bg-[#C69A55] hover:bg-[#E6BE7A] text-[#11100F] p-3 transition-colors disabled:opacity-60"
                aria-label="Subscribe to newsletter"
              >
                <Send className="w-4 h-4" />
              </button>
            </form>
          </div>
        </div>
      </div>

      <div className="border-t border-white/10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs tracking-wide text-[#B9ADA1]/80">
          <p>&copy; {currentYear} {settings.restaurantName} Restaurant. All Rights Reserved.</p>
          <div className="flex flex-wrap items-center gap-5">
            <Link href="/about" className="hover:text-[#C69A55] transition-colors">
              Privacy Policy
            </Link>
            <span aria-hidden="true" className="text-white/25">|</span>
            <Link href="/contact" className="hover:text-[#C69A55] transition-colors">
              Terms &amp; Conditions
            </Link>
            <span aria-hidden="true" className="text-white/25">|</span>
            <Link href="/admin" className="hover:text-[#C69A55] transition-colors">
              Admin Portal
            </Link>
          </div>
        </div>
      </div>
    </footer>
  );
}
