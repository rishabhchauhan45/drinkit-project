'use client';

import Link from 'next/link';
import { motion } from 'framer-motion';
import { Globe, MessageCircle, Share2, Video, ArrowUp } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';

const footerLinks = {
  categories: [
    { name: 'Whiskey & Scotch', href: '/products?category=WHISKEY' },
    { name: 'Vodka', href: '/products?category=VODKA' },
    { name: 'Beer & Craft Beer', href: '/products?category=BEER' },
    { name: 'Wine & Champagne', href: '/products?category=WINE' },
    { name: 'Gin & Tonic', href: '/products?category=GIN' },
    { name: 'Rum', href: '/products?category=RUM' },
    { name: 'Mixers & Snacks', href: '/products?category=MIXERS' },
  ],
  company: [
    { name: 'About Us', href: '#' },
    { name: 'Careers', href: '#' },
    { name: 'Blog', href: '#' },
    { name: 'Partner With Us', href: '/rider/login' },
    { name: 'Rider Portal', href: '/rider/login' },
    { name: 'Contact Support', href: '#' },
  ],
  legal: [
    { name: 'Terms of Service', href: '/terms' },
    { name: 'Privacy Policy', href: '/privacy' },
    { name: 'Refund Policy', href: '#' },
    { name: 'Age & Compliance', href: '#' },
    { name: 'Responsible Drinking', href: '#' },
  ],
};

export default function Footer() {
  const scrollToTop = () => {
    if (typeof window !== 'undefined') {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  return (
    <motion.footer
      initial={{ opacity: 0, y: 16 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 'some' }}
      transition={{ duration: 0.35 }}
      className="w-full border-t border-slate-200 dark:border-white/10 bg-white dark:bg-[#090D16]"
    >
      {/* Newsletter Section */}
      <div className="border-b border-slate-200 dark:border-white/10">
        <div className="container mx-auto px-4 py-10 max-w-7xl">
          <div className="flex flex-col md:flex-row items-center justify-between gap-6">
            <div>
              <h3 className="text-lg font-bold text-foreground">Stay updated with the best drops</h3>
              <p className="text-sm text-muted-foreground mt-1">
                Get exclusive reserve releases and flash deals delivered to your inbox.
              </p>
            </div>
            <div className="flex w-full max-w-md gap-2">
              <Input
                type="email"
                placeholder="Enter your email"
                className="flex-1 rounded-xl bg-slate-50 dark:bg-[#111827] border-slate-200 dark:border-white/10"
              />
              <Button className="rounded-xl bg-emerald-500 hover:bg-emerald-600 text-slate-950 font-bold px-5">
                Subscribe
              </Button>
            </div>
          </div>
        </div>
      </div>

      {/* Main Footer Links */}
      <div className="container mx-auto px-4 py-12 max-w-7xl">
        <div className="grid grid-cols-1 gap-10 sm:grid-cols-2 lg:grid-cols-5">
          {/* Brand */}
          <div className="lg:col-span-2 space-y-4">
            <Link href="/" className="flex items-center gap-2">
              <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-emerald-400 to-cyan-500">
                <span className="text-lg font-black text-slate-950">D</span>
              </div>
              <span className="text-xl font-extrabold text-foreground">
                Drink<span className="text-emerald-500">It</span>
              </span>
            </Link>
            <p className="text-sm text-muted-foreground max-w-xs leading-relaxed">
              Premium alcohol, craft beverages, and snacks delivered to your doorstep in 12 minutes. Fast, reliable, and fully 21+ compliant.
            </p>
            <div className="flex items-center gap-3 pt-2">
              <a
                href="#"
                className="flex h-9 w-9 items-center justify-center rounded-xl border border-slate-200 dark:border-white/10 bg-slate-100 dark:bg-[#111827] hover:border-emerald-500/40 hover:text-emerald-500 transition-colors"
                aria-label="Share"
              >
                <Share2 className="h-4 w-4" />
              </a>
              <a
                href="#"
                className="flex h-9 w-9 items-center justify-center rounded-xl border border-slate-200 dark:border-white/10 bg-slate-100 dark:bg-[#111827] hover:border-emerald-500/40 hover:text-emerald-500 transition-colors"
                aria-label="Message"
              >
                <MessageCircle className="h-4 w-4" />
              </a>
              <a
                href="#"
                className="flex h-9 w-9 items-center justify-center rounded-xl border border-slate-200 dark:border-white/10 bg-slate-100 dark:bg-[#111827] hover:border-emerald-500/40 hover:text-emerald-500 transition-colors"
                aria-label="Globe"
              >
                <Globe className="h-4 w-4" />
              </a>
              <a
                href="#"
                className="flex h-9 w-9 items-center justify-center rounded-xl border border-slate-200 dark:border-white/10 bg-slate-100 dark:bg-[#111827] hover:border-emerald-500/40 hover:text-emerald-500 transition-colors"
                aria-label="Video"
              >
                <Video className="h-4 w-4" />
              </a>
            </div>
          </div>

          {/* Categories */}
          <div className="space-y-4">
            <h4 className="text-xs font-bold uppercase tracking-wider text-foreground">
              Categories
            </h4>
            <nav className="flex flex-col gap-2.5">
              {footerLinks.categories.map((link) => (
                <Link
                  key={link.name}
                  href={link.href}
                  className="text-sm text-muted-foreground hover:text-emerald-500 transition-colors"
                >
                  {link.name}
                </Link>
              ))}
            </nav>
          </div>

          {/* Company */}
          <div className="space-y-4">
            <h4 className="text-xs font-bold uppercase tracking-wider text-foreground">
              Company
            </h4>
            <nav className="flex flex-col gap-2.5">
              {footerLinks.company.map((link) => (
                <Link
                  key={link.name}
                  href={link.href}
                  className="text-sm text-muted-foreground hover:text-emerald-500 transition-colors"
                >
                  {link.name}
                </Link>
              ))}
            </nav>
          </div>

          {/* Legal */}
          <div className="space-y-4">
            <h4 className="text-xs font-bold uppercase tracking-wider text-foreground">
              Legal
            </h4>
            <nav className="flex flex-col gap-2.5">
              {footerLinks.legal.map((link) => (
                <Link
                  key={link.name}
                  href={link.href}
                  className="text-sm text-muted-foreground hover:text-emerald-500 transition-colors"
                >
                  {link.name}
                </Link>
              ))}
            </nav>
          </div>
        </div>
      </div>

      {/* Bottom Bar + Back to Top */}
      <div className="border-t border-slate-200 dark:border-white/10">
        <div className="container mx-auto px-4 py-6 max-w-7xl">
          <div className="flex flex-col md:flex-row items-center justify-between gap-4">
            <p className="text-xs text-muted-foreground">
              © {new Date().getFullYear()} DrinkIt Technologies Pvt. Ltd. All rights reserved.
            </p>
            <p className="text-xs text-center font-medium bg-amber-500/10 border border-amber-500/20 text-amber-700 dark:text-amber-300 px-3 py-1.5 rounded-lg">
              ⚠️ WARNING: Drinking alcohol is injurious to health. Only for persons above 21 years of age.
            </p>
            <motion.button
              whileHover={{ y: -2 }}
              whileTap={{ scale: 0.96 }}
              onClick={scrollToTop}
              className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 dark:border-white/10 bg-slate-100 dark:bg-[#111827] px-3.5 py-1.5 text-xs font-bold text-foreground hover:border-emerald-500/40 hover:text-emerald-500 transition-colors"
            >
              <span>Back to top</span>
              <ArrowUp className="h-3.5 w-3.5" />
            </motion.button>
          </div>
        </div>
      </div>
    </motion.footer>
  );
}
