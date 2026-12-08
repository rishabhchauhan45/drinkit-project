'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Zap,
  ShieldCheck,
  Search,
  ArrowRight,
  Sparkles,
  Flame,
  Snowflake,
  Wine,
  Clock,
} from 'lucide-react';
import { useDispatch } from 'react-redux';
import { setSearchOpen } from '@/store/slices/uiSlice';
import { CATEGORY_IMAGE_MAP, HERO_BANNER_IMAGE, handleImageError } from '@/lib/images';

const heroSlides = [
  {
    id: 1,
    badge: '12-MIN EXPRESS • DARK STORE LIVE',
    title: 'Chilled Spirits,',
    highlight: 'Delivered in 12 Mins.',
    description:
      'Rare single malts, craft beers, vintage wines, and chilled mixers dispatched straight from climate-controlled dark stores.',
    ctaLabel: 'Shop Spirits',
    ctaHref: '/products?category=WHISKEY',
    image: HERO_BANNER_IMAGE,
    caption: 'Reserve Collection • 4°C Dispatched',
    accent: 'from-emerald-400 via-teal-400 to-cyan-400',
  },
  {
    id: 2,
    badge: 'WEEKEND PARTY DROP • UP TO 25% OFF',
    title: 'Weekend Party,',
    highlight: 'Ice-Cold Beers in 12m.',
    description:
      'Stock up on craft IPAs, Belgian wheat beers, and crisp lagers with zero warm-bottle compromises.',
    ctaLabel: 'Explore Beers',
    ctaHref: '/products?category=BEER',
    image: CATEGORY_IMAGE_MAP.BEER,
    caption: 'Weekend Party • Flat 20% Off',
    accent: 'from-amber-400 via-orange-400 to-yellow-300',
  },
  {
    id: 3,
    badge: 'CURATED COMBOS • MIXERS & SNACKS',
    title: 'Mixers & Snacks,',
    highlight: 'Complete Home Bar.',
    description:
      'Tonic waters, ginger ale, artisanal cocktail syrups, and gourmet bar bites paired by our AI Sommelier.',
    ctaLabel: 'Shop Combos',
    ctaHref: '/products?category=MIXERS',
    image: CATEGORY_IMAGE_MAP.MIXERS,
    caption: 'Mixers & Bar Snacks • 12m Express',
    accent: 'from-cyan-400 via-sky-400 to-emerald-400',
  },
];

const heroSearchHints = [
  "Search 'Glenfiddich 12', 'Kingfisher Ultra'...",
  "Search 'Tonic Water', 'Sula Shiraz'...",
  "Search 'Monkey 47 Gin', 'Party Ice'...",
];

export default function HeroSection() {
  const [currentSlide, setCurrentSlide] = useState(0);
  const [hintIdx, setHintIdx] = useState(0);
  const dispatch = useDispatch();

  useEffect(() => {
    const timer = setInterval(() => {
      setCurrentSlide((prev) => (prev + 1) % heroSlides.length);
    }, 5200);
    return () => clearInterval(timer);
  }, []);

  useEffect(() => {
    const hintTimer = setInterval(() => {
      setHintIdx((prev) => (prev + 1) % heroSearchHints.length);
    }, 3000);
    return () => clearInterval(hintTimer);
  }, []);

  const activeSlide = heroSlides[currentSlide];

  return (
    <section className="relative overflow-hidden py-6 lg:py-10 bg-transparent border-b border-slate-200/70 dark:border-white/10">
      {/* Subtle Ambient Glows */}
      <div className="pointer-events-none absolute -top-28 left-1/4 h-72 w-72 rounded-full bg-emerald-500/15 blur-[110px]" />
      <div className="pointer-events-none absolute -bottom-24 right-1/4 h-72 w-72 rounded-full bg-cyan-500/15 blur-[110px]" />

      <div className="container mx-auto px-4 max-w-7xl relative z-10">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 lg:gap-5">
          {/* Primary Bento Tile (7 cols) */}
          <motion.div
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.45 }}
            className="lg:col-span-7 relative rounded-3xl border border-slate-200 dark:border-white/10 bg-white/90 dark:bg-[#111827]/90 backdrop-blur-xl p-6 sm:p-8 lg:p-10 shadow-soft-md overflow-hidden flex flex-col justify-between min-h-[400px]"
          >
            <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_top_right,rgba(16,185,129,0.14),transparent_55%)]" />

            <div className="relative z-10">
              {/* Top Pill + Slide Indicators */}
              <div className="flex flex-wrap items-center justify-between gap-3 mb-6">
                <div className="inline-flex items-center gap-2 rounded-full border border-emerald-500/30 bg-emerald-500/10 px-3 py-1 text-[11px] font-bold tracking-wider text-emerald-700 dark:text-emerald-300 uppercase">
                  <Zap className="h-3.5 w-3.5 text-amber-500 dark:text-amber-400" />
                  {activeSlide.badge}
                </div>

                <div className="flex items-center gap-1.5">
                  {heroSlides.map((s, idx) => (
                    <button
                      key={s.id}
                      onClick={() => setCurrentSlide(idx)}
                      aria-label={`Slide ${idx + 1}`}
                      className={`h-1.5 rounded-full transition-all duration-300 ${
                        idx === currentSlide
                          ? 'w-7 bg-emerald-500'
                          : 'w-2 bg-slate-300 dark:bg-white/20 hover:bg-emerald-400/60'
                      }`}
                    />
                  ))}
                </div>
              </div>

              {/* Dynamic Headline */}
              <AnimatePresence mode="wait">
                <motion.div
                  key={activeSlide.id}
                  initial={{ opacity: 0, y: 12 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -12 }}
                  transition={{ duration: 0.3 }}
                >
                  <h1 className="text-3xl sm:text-5xl lg:text-[3.25rem] font-black tracking-tight text-slate-900 dark:text-white leading-[1.08] mb-3">
                    {activeSlide.title}
                    <br />
                    <span className={`bg-gradient-to-r ${activeSlide.accent} bg-clip-text text-transparent`}>
                      {activeSlide.highlight}
                    </span>
                  </h1>

                  <p className="text-sm sm:text-base text-slate-600 dark:text-slate-300 max-w-xl mb-6 leading-relaxed">
                    {activeSlide.description}
                  </p>

                  <div className="flex flex-wrap items-center gap-3 mb-7">
                    <Link href={activeSlide.ctaHref}>
                      <motion.span
                        whileHover={{ scale: 1.02 }}
                        whileTap={{ scale: 0.97 }}
                        className="inline-flex items-center gap-2 rounded-xl bg-emerald-500 hover:bg-emerald-400 px-5 py-3 text-sm font-extrabold text-slate-950 shadow-lg shadow-emerald-500/25 transition-colors cursor-pointer"
                      >
                        {activeSlide.ctaLabel}
                        <ArrowRight className="h-4 w-4" />
                      </motion.span>
                    </Link>
                    <Link href="/products?sort=discount">
                      <motion.span
                        whileHover={{ scale: 1.02 }}
                        whileTap={{ scale: 0.97 }}
                        className="inline-flex items-center gap-2 rounded-xl border border-slate-200 dark:border-white/10 bg-slate-100 dark:bg-white/5 hover:bg-slate-200 dark:hover:bg-white/10 px-4 py-3 text-sm font-semibold text-foreground transition-colors cursor-pointer"
                      >
                        <Flame className="h-4 w-4 text-amber-500" />
                        Flash Deals
                      </motion.span>
                    </Link>
                  </div>
                </motion.div>
              </AnimatePresence>
            </div>

            {/* Quick Search + Trust Pills */}
            <div className="relative z-10 space-y-4">
              <button
                onClick={() => dispatch(setSearchOpen(true))}
                className="flex w-full items-center gap-3 rounded-2xl border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-[#090D16] px-4 py-3.5 text-left hover:border-emerald-500/50 transition-all shadow-inner"
              >
                <Search className="h-4 w-4 text-emerald-500 shrink-0" />
                <div className="relative flex-1 h-5 overflow-hidden">
                  <AnimatePresence mode="wait">
                    <motion.span
                      key={hintIdx}
                      initial={{ y: 12, opacity: 0 }}
                      animate={{ y: 0, opacity: 1 }}
                      exit={{ y: -12, opacity: 0 }}
                      transition={{ duration: 0.25 }}
                      className="block truncate text-sm text-muted-foreground"
                    >
                      {heroSearchHints[hintIdx]}
                    </motion.span>
                  </AnimatePresence>
                </div>
                <span className="rounded-lg bg-emerald-500/15 px-2.5 py-1 text-[11px] font-bold text-emerald-600 dark:text-emerald-400">
                  Instant Search
                </span>
              </button>

              <div className="flex flex-wrap items-center gap-2.5 text-xs font-semibold">
                <div className="flex items-center gap-1.5 rounded-xl border border-slate-200 dark:border-white/10 bg-slate-100/80 dark:bg-white/5 px-3 py-1.5 text-slate-700 dark:text-slate-200">
                  <Clock className="h-3.5 w-3.5 text-emerald-500" />
                  12-Min Express
                </div>
                <div className="flex items-center gap-1.5 rounded-xl border border-slate-200 dark:border-white/10 bg-slate-100/80 dark:bg-white/5 px-3 py-1.5 text-slate-700 dark:text-slate-200">
                  <ShieldCheck className="h-3.5 w-3.5 text-cyan-500" />
                  21+ Aadhaar e-KYC
                </div>
                <div className="flex items-center gap-1.5 rounded-xl border border-slate-200 dark:border-white/10 bg-slate-100/80 dark:bg-white/5 px-3 py-1.5 text-slate-700 dark:text-slate-200">
                  <Snowflake className="h-3.5 w-3.5 text-amber-500" />
                  Chilled Dispatch
                </div>
              </div>
            </div>
          </motion.div>

          {/* Right Bento Column (5 cols): Featured Hero Image Card + Express Promo Sub-Cards */}
          <div className="lg:col-span-5 flex flex-col gap-4 lg:gap-5">
            {/* Featured Right-Side Hero Visual Container */}
            <motion.div
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.45, delay: 0.08 }}
              whileHover={{ y: -3 }}
              whileTap={{ scale: 0.99 }}
              className="relative h-60 sm:h-64 lg:h-[250px] rounded-3xl border border-slate-200 dark:border-white/10 bg-slate-900 overflow-hidden shadow-soft-lg group"
            >
              <Link href={activeSlide.ctaHref} className="block h-full w-full relative">
                <AnimatePresence mode="wait">
                  <motion.img
                    key={activeSlide.image}
                    src={activeSlide.image}
                    alt={activeSlide.title}
                    onError={(e) => handleImageError(e, HERO_BANNER_IMAGE)}
                    initial={{ opacity: 0.4, scale: 1.04 }}
                    animate={{ opacity: 1, scale: 1 }}
                    exit={{ opacity: 0.4 }}
                    transition={{ duration: 0.4 }}
                    className="h-full w-full object-cover object-center group-hover:scale-105 transition-transform duration-700"
                  />
                </AnimatePresence>

                {/* Subtle Gradient Overlay for crisp text contrast */}
                <div className="absolute inset-0 bg-gradient-to-t from-slate-950/90 via-slate-950/30 to-transparent" />

                <div className="absolute top-3.5 left-3.5 right-3.5 flex items-center justify-between">
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-slate-950/75 backdrop-blur-md border border-white/15 px-3 py-1 text-[10px] font-bold text-emerald-300">
                    <span className="h-1.5 w-1.5 rounded-full bg-emerald-400 animate-ping" />
                    ● Live Curated
                  </span>
                  <span className="rounded-full bg-emerald-500 px-2.5 py-0.5 text-[10px] font-extrabold text-slate-950 shadow-sm">
                    12m Delivery
                  </span>
                </div>

                <div className="absolute bottom-4 left-4 right-4 flex items-end justify-between gap-2">
                  <div>
                    <p className="text-[11px] font-semibold text-emerald-300 uppercase tracking-wider">
                      {activeSlide.caption}
                    </p>
                    <h2 className="text-lg font-extrabold text-white leading-tight mt-0.5">
                      {activeSlide.title} {activeSlide.highlight}
                    </h2>
                  </div>
                  <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-white/15 backdrop-blur-md border border-white/20 text-white group-hover:bg-emerald-500 group-hover:text-slate-950 transition-colors">
                    <ArrowRight className="h-4 w-4" />
                  </span>
                </div>
              </Link>
            </motion.div>

            {/* Bottom Split Bento Sub-Cards */}
            <div className="grid grid-cols-2 gap-4 flex-1">
              {/* Express Beer Card */}
              <motion.div
                initial={{ opacity: 0, y: 16 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.45, delay: 0.14 }}
                whileHover={{ y: -3 }}
                whileTap={{ scale: 0.98 }}
              >
                <Link
                  href="/products?category=BEER"
                  className="group relative flex flex-col justify-between h-full min-h-[165px] rounded-3xl border border-slate-200 dark:border-white/10 bg-slate-900 overflow-hidden p-4 sm:p-5 shadow-soft-sm"
                >
                  <img
                    src={CATEGORY_IMAGE_MAP.BEER}
                    alt="Craft & Draught Beers"
                    onError={handleImageError}
                    className="pointer-events-none absolute inset-0 h-full w-full object-cover opacity-55 group-hover:scale-105 transition-transform duration-500"
                  />
                  <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-slate-950/95 via-slate-950/60 to-slate-950/30" />
                  <div className="relative z-10 flex h-9 w-9 items-center justify-center rounded-xl bg-amber-500/20 backdrop-blur-md border border-amber-400/30 text-amber-300">
                    <Flame className="h-4 w-4" />
                  </div>
                  <div className="relative z-10 mt-4">
                    <p className="text-[10px] font-bold uppercase tracking-wider text-amber-300">
                      4°C Chilled
                    </p>
                    <h3 className="text-sm sm:text-base font-extrabold text-white mt-0.5 leading-snug">
                      Craft & Draught Beers
                    </h3>
                  </div>
                  <div className="relative z-10 mt-2 flex items-center text-xs font-bold text-amber-300 gap-1">
                    Order Cold <ArrowRight className="h-3 w-3 group-hover:translate-x-1 transition-transform" />
                  </div>
                </Link>
              </motion.div>

              {/* Reserve Wines & Malts Card */}
              <motion.div
                initial={{ opacity: 0, y: 16 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.45, delay: 0.2 }}
                whileHover={{ y: -3 }}
                whileTap={{ scale: 0.98 }}
              >
                <Link
                  href="/products?category=MIXERS"
                  className="group relative flex flex-col justify-between h-full min-h-[165px] rounded-3xl border border-slate-200 dark:border-white/10 bg-slate-900 overflow-hidden p-4 sm:p-5 shadow-soft-sm"
                >
                  <img
                    src={CATEGORY_IMAGE_MAP.MIXERS}
                    alt="Mixers & Bar Combos"
                    onError={handleImageError}
                    className="pointer-events-none absolute inset-0 h-full w-full object-cover opacity-55 group-hover:scale-105 transition-transform duration-500"
                  />
                  <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-slate-950/95 via-slate-950/60 to-slate-950/30" />
                  <div className="relative z-10 flex items-center justify-between">
                    <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-cyan-500/20 backdrop-blur-md border border-cyan-400/30 text-cyan-300">
                      <Sparkles className="h-4 w-4" />
                    </div>
                    <span className="rounded-full bg-emerald-500 px-2 py-0.5 text-[10px] font-extrabold text-slate-950">
                      COMBO
                    </span>
                  </div>
                  <div className="relative z-10 mt-4">
                    <p className="text-[10px] font-bold uppercase tracking-wider text-cyan-300">
                      Tonics & Snacks
                    </p>
                    <h3 className="text-sm sm:text-base font-extrabold text-white mt-0.5 leading-snug">
                      Mixers & Party Combos
                    </h3>
                  </div>
                  <div className="relative z-10 mt-2 flex items-center text-xs font-bold text-cyan-300 gap-1">
                    Build Bar <ArrowRight className="h-3 w-3 group-hover:translate-x-1 transition-transform" />
                  </div>
                </Link>
              </motion.div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
