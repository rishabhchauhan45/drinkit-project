'use client';

import Link from 'next/link';
import { motion } from 'framer-motion';
import AmbientBackground from '@/components/layout/AmbientBackground';
import { HERO_BANNER_IMAGE, handleImageError } from '@/lib/images';

export default function AuthLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className="relative flex min-h-screen bg-transparent">
      <AmbientBackground variant="auth" />

      {/* Left Side: Form */}
      <div className="flex w-full flex-col justify-center px-4 py-12 sm:px-6 lg:w-[45%] lg:px-20 xl:w-2/5">
        <div className="mx-auto w-full max-w-sm rounded-3xl border border-slate-200/80 dark:border-white/10 bg-white/85 dark:bg-[#111827]/85 backdrop-blur-xl p-6 sm:p-8 shadow-soft-lg">
          <Link href="/" className="mb-8 flex items-center gap-2.5">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-emerald-400 to-cyan-500 shadow-md shadow-emerald-500/20">
              <span className="text-xl font-black text-slate-950">D</span>
            </div>
            <span className="text-2xl font-extrabold text-foreground">
              Drink<span className="text-emerald-500">It</span>
            </span>
          </Link>
          {children}
        </div>
      </div>

      {/* Right Side: Featured Banner & Testimonial */}
      <div className="relative hidden w-full lg:block lg:w-[55%] xl:w-3/5 overflow-hidden">
        <img
          src={HERO_BANNER_IMAGE}
          alt="Premium drinks"
          onError={handleImageError}
          className="absolute inset-0 h-full w-full object-cover opacity-85"
        />
        <div className="absolute inset-0 bg-gradient-to-br from-slate-950/85 via-slate-950/55 to-emerald-950/75" />

        {/* Animated quote box */}
        <div className="absolute bottom-16 left-16 right-16">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.2, duration: 0.6 }}
            className="rounded-3xl border border-white/15 bg-slate-950/70 backdrop-blur-xl p-8 shadow-2xl max-w-lg"
          >
            <div className="mb-5 flex gap-1">
              {[1, 2, 3, 4, 5].map((star) => (
                <svg key={star} className="h-5 w-5 text-amber-400 fill-amber-400" viewBox="0 0 20 20">
                  <path d="M9.049 2.927c.3-.921 1.603-.921 1.902 0l1.07 3.292a1 1 0 00.95.69h3.462c.969 0 1.371 1.24.588 1.81l-2.8 2.034a1 1 0 00-.364 1.118l1.07 3.292c.3.921-.755 1.688-1.54 1.118l-2.8-2.034a1 1 0 00-1.175 0l-2.8 2.034c-.784.57-1.838-.197-1.539-1.118l1.07-3.292a1 1 0 00-.364-1.118L2.98 8.72c-.783-.57-.38-1.81.588-1.81h3.461a1 1 0 00.951-.69l1.07-3.292z" />
                </svg>
              ))}
            </div>
            <p className="mb-6 text-2xl font-medium leading-relaxed text-white">
              &ldquo;The most premium and reliable alcohol delivery service I&apos;ve ever used. The DrinkIt Black collection arrives frosty in 12 minutes.&rdquo;
            </p>
            <div className="flex items-center gap-4">
              <div className="h-12 w-12 rounded-full overflow-hidden border-2 border-emerald-400/40 bg-slate-900">
                <img
                  src="https://images.unsplash.com/photo-1599566150163-29194dcaad36?w=100&auto=format&fit=crop&q=60"
                  alt="Arjun Kapoor"
                  onError={handleImageError}
                  className="h-full w-full object-cover"
                />
              </div>
              <div>
                <p className="font-semibold text-white">Arjun Kapoor</p>
                <p className="text-sm text-emerald-300/80">Connoisseur Member</p>
              </div>
            </div>
          </motion.div>
        </div>
      </div>
    </div>
  );
}
