'use client';

import Link from 'next/link';
import { ArrowRight, Award, Flame, Leaf, Sparkles } from 'lucide-react';
import { DishImage } from '../components/DishImage';
import { OrnamentDivider } from '../components/OrnamentDivider';
import { IMAGES } from '../data/seedData';

export function AboutPage() {
  return (
    <div className="pt-24 pb-20 bg-[#11100F] text-[#F6EFE5]">
      {/* Hero Banner */}
      <section className="relative py-20 bg-[#1B1715] border-b border-[#C69A55]/15">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 grid grid-cols-1 lg:grid-cols-12 gap-12 items-center">
          <div className="lg:col-span-6">
            <p className="text-xs font-semibold tracking-[0.22em] uppercase text-[#C69A55] mb-3">OUR HERITAGE</p>
            <h1 className="font-display text-4xl sm:text-5xl font-bold text-[#FFFFFF] leading-tight mb-4">
              A Passion For Flavor,
              <br />A Love For People
            </h1>
            <OrnamentDivider color="burgundy" align="left" className="mb-6" />
            <p className="text-base text-[#B9ADA1] leading-relaxed mb-5">
              Founded in the heart of the Culinary District, Flavory Savoria brings together timeless European wood-fire technique
              and contemporary steakhouse craftsmanship. Every cut is dry-aged in-house for 28 days, and every ribbon of
              pasta is rolled fresh each morning.
            </p>
            <p className="text-base text-[#B9ADA1] leading-relaxed mb-8">
              Whether you join us beneath the warm glow of our brass chandeliers or order our signature dishes for an
              evening at home, our kitchen promises unhurried hospitality and unforgettable depth of flavor.
            </p>
            <div className="flex flex-wrap gap-4">
              <Link
                href="/menu"
                className="inline-flex items-center gap-2 px-6 py-3 rounded-md bg-[#C69A55] hover:bg-[#E6BE7A] text-[#11100F] text-xs font-bold uppercase tracking-[0.14em] transition-colors"
              >
                Explore Menu <ArrowRight className="w-4 h-4" />
              </Link>
              <Link
                href="/reservation"
                className="inline-flex items-center gap-2 px-6 py-3 rounded-md border border-[#C69A55]/50 hover:border-[#C69A55] text-[#F6EFE5] text-xs font-semibold uppercase tracking-[0.14em] transition-colors"
              >
                Reserve a Table
              </Link>
            </div>
          </div>

          <div className="lg:col-span-6 grid grid-cols-2 gap-4">
            <div className="rounded-xl overflow-hidden border border-[#C69A55]/20 aspect-[4/3] col-span-2">
              <DishImage src={IMAGES.aboutPasta} alt="Artisanal kitchen pasta preparation" className="w-full h-full object-cover" />
            </div>
            <div className="rounded-xl overflow-hidden border border-[#C69A55]/20 aspect-[4/3]">
              <DishImage src={IMAGES.heroSteak} alt="Candlelit prime ribeye dining table" className="w-full h-full object-cover" />
            </div>
            <div className="rounded-xl overflow-hidden border border-[#C69A55]/20 aspect-[4/3]">
              <DishImage src={IMAGES.burrataStarter} alt="Heirloom burrata starter" className="w-full h-full object-cover" />
            </div>
          </div>
        </div>
      </section>

      {/* Culinary Pillars */}
      <section className="py-20 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="text-center mb-14">
          <p className="text-xs font-semibold tracking-[0.2em] uppercase text-[#C69A55] mb-2">THE FLAVORY SAVORIA STANDARD</p>
          <h2 className="font-display text-3xl sm:text-4xl font-bold text-[#FFFFFF] mb-4">Crafted Without Compromise</h2>
          <OrnamentDivider color="gold" align="center" />
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          {[
            {
              icon: Flame,
              title: 'White Oak Hearth',
              text: 'Our steaks and sourdough pizzas kiss seasoned white oak embers at 850°F for unmatched caramelization.',
            },
            {
              icon: Leaf,
              title: 'Seasonal Provenance',
              text: 'We partner directly with family farms for heirloom tomatoes, pasture-raised poultry, and cold-pressed oils.',
            },
            {
              icon: Award,
              title: '28-Day Dry Aging',
              text: 'In-house Himalayan salt-lined aging chambers tenderize every prime ribeye and strip cut.',
            },
            {
              icon: Sparkles,
              title: 'Bespoke Hospitality',
              text: 'Sommelier pairings, dietary care, and attentive pacing designed around your evening.',
            },
          ].map((item) => {
            const Icon = item.icon;
            return (
              <div key={item.title} className="bg-[#1B1715] border border-[#C69A55]/15 rounded-xl p-7">
                <div className="w-11 h-11 rounded-full border border-[#C69A55]/40 flex items-center justify-center text-[#C69A55] mb-5">
                  <Icon className="w-5 h-5" />
                </div>
                <h3 className="font-display text-xl font-semibold text-[#F6EFE5] mb-2">{item.title}</h3>
                <p className="text-sm text-[#B9ADA1] leading-relaxed">{item.text}</p>
              </div>
            );
          })}
        </div>
      </section>

      {/* Kitchen & Craft Stats */}
      <section className="py-16 bg-[#650F26] border-y border-[#C69A55]/25">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 grid grid-cols-2 lg:grid-cols-4 gap-8 text-center">
          {[
            { metric: '28 Days', label: 'In-House Dry Aging' },
            { metric: '48 Hours', label: 'Sourdough Fermentation' },
            { metric: '100%', label: 'Handmade Daily Pasta' },
            { metric: '4.9 ★', label: 'Guest Dining Rating' },
          ].map((stat) => (
            <div key={stat.label}>
              <p className="font-display text-3xl sm:text-4xl font-bold text-[#E6BE7A] tabular-nums mb-1">{stat.metric}</p>
              <p className="text-xs uppercase tracking-[0.16em] text-[#F6EFE5]/85">{stat.label}</p>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
