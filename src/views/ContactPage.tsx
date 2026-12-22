'use client';

import React, { useState } from 'react';
import { CheckCircle2, Clock, Mail, MapPin, Phone, Send } from 'lucide-react';
import { validateContactInquiryAction } from '@/src/app/actions/restaurant';
import { DishImage } from '../components/DishImage';
import { useStore } from '../context/StoreContext';
import { useToast } from '../context/ToastContext';
import { IMAGES } from '../data/seedData';
import { submitContactMessage } from '../services/firestoreService';

export function ContactPage() {
  const { settings } = useStore();
  const { showToast } = useToast();

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [subject, setSubject] = useState('');
  const [message, setMessage] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [sent, setSent] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      const check = await validateContactInquiryAction({ name, email, phone, subject, message });
      if (!check.ok || !check.data) {
        showToast('Incomplete Form', check.error || 'Please fill out all required fields.', 'error');
        return;
      }
      await submitContactMessage(check.data);
      setSent(true);
      setName('');
      setEmail('');
      setPhone('');
      setSubject('');
      setMessage('');
      showToast('Message Sent', 'Our concierge team will reply shortly.');
    } catch {
      showToast('Submission Failed', 'Could not send message. Please try again.', 'error');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="bg-[#11100F] min-h-screen pb-20">
      {/* Contact Hero Banner */}
      <section className="relative min-h-[460px] sm:min-h-[540px] lg:min-h-[640px] flex items-center justify-center overflow-hidden">
        <div className="absolute inset-0">
          <DishImage
            src={IMAGES.contactHeroEmpty}
            alt="Flavory Savoria serene empty dining room"
            eager
            className="w-full h-full object-cover brightness-115 contrast-[1.03]"
          />
          <div className="absolute inset-0 bg-gradient-to-b from-[#11100F]/45 via-[#11100F]/15 to-[#11100F]/90" />
        </div>
        <h1 className="relative z-10 font-display text-4xl sm:text-6xl lg:text-[64px] font-bold text-[#FFFFFF] tracking-tight text-center px-4 pt-12 drop-shadow-[0_4px_24px_rgba(0,0,0,0.8)]">
          Get In Touch
        </h1>
      </section>

      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 pt-10">

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
          <div className="lg:col-span-5 bg-[#1B1715] border border-[#C69A55]/20 rounded-xl p-7 space-y-6">
            <h2 className="font-display text-2xl font-semibold text-[#F6EFE5]">Visit {settings.restaurantName}</h2>
            <p className="text-sm text-[#B9ADA1] leading-relaxed">
              Reach out for private dining room bookings, sommelier pairings, dietary accommodations, or catering inquiries.
            </p>

            <div className="space-y-4 text-sm text-[#B9ADA1]">
              <div className="flex items-start gap-3">
                <MapPin className="w-5 h-5 text-[#C69A55] shrink-0 mt-0.5" />
                <div>
                  <p className="text-[#F6EFE5] font-medium">Address</p>
                  <p>{settings.address}</p>
                </div>
              </div>
              <div className="flex items-start gap-3">
                <Phone className="w-5 h-5 text-[#C69A55] shrink-0 mt-0.5" />
                <div>
                  <p className="text-[#F6EFE5] font-medium">Reservations Desk</p>
                  <p className="tabular-nums">{settings.phone}</p>
                </div>
              </div>
              <div className="flex items-start gap-3">
                <Mail className="w-5 h-5 text-[#C69A55] shrink-0 mt-0.5" />
                <div>
                  <p className="text-[#F6EFE5] font-medium">Email</p>
                  <p>{settings.email}</p>
                </div>
              </div>
              <div className="flex items-start gap-3">
                <Clock className="w-5 h-5 text-[#C69A55] shrink-0 mt-0.5" />
                <div>
                  <p className="text-[#F6EFE5] font-medium">Hours</p>
                  <p>{settings.openingHours}</p>
                </div>
              </div>
            </div>
          </div>

          <div className="lg:col-span-7 bg-[#1B1715] border border-[#C69A55]/20 rounded-xl p-7">
            {sent ? (
              <div className="py-12 text-center space-y-4">
                <CheckCircle2 className="w-12 h-12 text-[#C69A55] mx-auto" />
                <h2 className="font-display text-2xl font-semibold text-[#F6EFE5]">Thank You For Reaching Out</h2>
                <p className="text-sm text-[#B9ADA1]">Our hospitality concierge has received your inquiry.</p>
                <button
                  type="button"
                  onClick={() => setSent(false)}
                  className="px-6 py-2.5 rounded-md bg-[#C69A55] text-[#11100F] text-xs font-bold uppercase tracking-wider"
                >
                  Send Another Message
                </button>
              </div>
            ) : (
              <form onSubmit={handleSubmit} className="space-y-4">
                <h2 className="font-display text-2xl font-semibold text-[#F6EFE5] mb-2">Send a Message</h2>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <input
                    type="text"
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Your Name *"
                    className="bg-[#11100F] border border-white/15 rounded-md px-3.5 py-2.5 text-sm text-[#F6EFE5] focus:outline-none focus:border-[#C69A55]"
                  />
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="Email Address *"
                    className="bg-[#11100F] border border-white/15 rounded-md px-3.5 py-2.5 text-sm text-[#F6EFE5] focus:outline-none focus:border-[#C69A55]"
                  />
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <input
                    type="tel"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="Phone Number (Optional)"
                    className="bg-[#11100F] border border-white/15 rounded-md px-3.5 py-2.5 text-sm text-[#F6EFE5] focus:outline-none focus:border-[#C69A55]"
                  />
                  <input
                    type="text"
                    required
                    value={subject}
                    onChange={(e) => setSubject(e.target.value)}
                    placeholder="Subject *"
                    className="bg-[#11100F] border border-white/15 rounded-md px-3.5 py-2.5 text-sm text-[#F6EFE5] focus:outline-none focus:border-[#C69A55]"
                  />
                </div>
                <textarea
                  rows={5}
                  required
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                  placeholder="How can our kitchen or concierge assist you? *"
                  className="w-full bg-[#11100F] border border-white/15 rounded-md px-3.5 py-2.5 text-sm text-[#F6EFE5] focus:outline-none focus:border-[#C69A55]"
                />
                <button
                  type="submit"
                  disabled={submitting}
                  className="inline-flex items-center gap-2 px-7 py-3.5 rounded-md bg-[#C69A55] hover:bg-[#E6BE7A] text-[#11100F] text-xs font-bold uppercase tracking-[0.14em] transition-colors disabled:opacity-50"
                >
                  <Send className="w-4 h-4" />
                  {submitting ? 'Sending...' : 'Send Inquiry'}
                </button>
              </form>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
