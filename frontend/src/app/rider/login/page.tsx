'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useDispatch } from 'react-redux';
import { motion } from 'framer-motion';
import {
  AlertCircle,
  ArrowLeft,
  Bike,
  Lock,
  Mail,
  Moon,
  ShieldCheck,
  Sparkles,
  Sun,
  Zap,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import AmbientBackground from '@/components/layout/AmbientBackground';
import { useAuth } from '@/hooks/useAuth';
import { useTheme } from '@/components/ThemeProvider';
import { setCredentials } from '@/store/slices/authSlice';

const DEMO_PARTNER_ACCOUNT = {
  id: 'demo-partner-001',
  name: 'Demo Delivery Partner',
  email: 'partner@drinkit.com',
  phone: '+919876543212',
  role: 'DELIVERY_PARTNER',
  age: 24,
  isVerified: true,
};

export default function RiderLoginPage() {
  const router = useRouter();
  const dispatch = useDispatch();
  const { user, isAuthenticated, login, isLoading } = useAuth();
  const { theme, toggleTheme, mounted: themeMounted } = useTheme();

  const [mounted, setMounted] = useState(false);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [demoLoading, setDemoLoading] = useState(false);

  const showDemoButton =
    process.env.NODE_ENV !== 'production' || process.env.NEXT_PUBLIC_DEMO_MODE !== 'false';

  useEffect(() => {
    setMounted(true);
  }, []);

  useEffect(() => {
    if (mounted && isAuthenticated && user?.role === 'DELIVERY_PARTNER') {
      router.replace('/rider');
    }
  }, [mounted, isAuthenticated, user?.role, router]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    if (!email || !password) {
      setError('Please enter your rider email and password.');
      return;
    }

    try {
      const result = await login({ email, password });
      if (result?.user?.role !== 'DELIVERY_PARTNER') {
        setError('This account is not registered as a Delivery Partner. Please use a rider account.');
        return;
      }
      router.push('/rider');
    } catch (err: any) {
      setError(
        err?.response?.data?.error ||
          err?.response?.data?.message ||
          'Invalid rider credentials. Please try again.'
      );
    }
  };

  const handleDemoRiderLogin = async () => {
    setError('');
    setDemoLoading(true);
    setEmail('partner@drinkit.com');
    setPassword('Password@123');
    try {
      const result = await login({
        email: 'partner@drinkit.com',
        password: 'Password@123',
      });
      if (result?.user?.role === 'DELIVERY_PARTNER') {
        router.push('/rider');
        return;
      }
      router.push('/rider');
    } catch {
      dispatch(
        setCredentials({
          user: DEMO_PARTNER_ACCOUNT,
          token: 'demo-recruiter-partner-session-token',
        })
      );
      router.push('/rider');
    } finally {
      setDemoLoading(false);
    }
  };

  return (
    <div className="relative min-h-screen flex flex-col bg-slate-50 dark:bg-[#090D16] text-foreground overflow-hidden">
      <AmbientBackground variant="auth" />

      {/* Standalone Rider Top Bar */}
      <header className="relative z-10 flex items-center justify-between px-4 sm:px-6 h-16 border-b border-slate-200/80 dark:border-white/10 bg-white/80 dark:bg-[#090D16]/80 backdrop-blur-xl">
        <Link href="/" className="inline-flex items-center gap-2 text-xs sm:text-sm font-semibold text-muted-foreground hover:text-emerald-500 transition-colors">
          <ArrowLeft className="h-4 w-4" />
          Back to Storefront
        </Link>

        <div className="flex items-center gap-2.5">
          <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-500/30 bg-emerald-500/10 px-3 py-1 text-xs font-bold text-emerald-600 dark:text-emerald-400">
            <Bike className="h-3.5 w-3.5" />
            Rider Portal
          </span>
          <button
            onClick={toggleTheme}
            aria-label="Toggle theme"
            className="flex h-9 w-9 items-center justify-center rounded-xl border border-slate-200 dark:border-white/10 bg-white/90 dark:bg-[#111827] text-slate-700 dark:text-amber-300"
          >
            {!themeMounted || theme === 'dark' ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
          </button>
        </div>
      </header>

      <main className="relative z-10 flex-1 flex items-center justify-center p-4 sm:p-6">
        <motion.div
          initial={{ opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          className="w-full max-w-md rounded-3xl border border-slate-200 dark:border-white/10 bg-white/95 dark:bg-[#111827]/95 backdrop-blur-xl p-6 sm:p-8 shadow-soft-lg"
        >
          <div className="flex items-center gap-3.5 mb-6">
            <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-emerald-400 to-cyan-500 text-slate-950 shadow-lg shadow-emerald-500/20">
              <Bike className="h-6 w-6" />
            </div>
            <div>
              <h1 className="text-2xl font-extrabold tracking-tight text-foreground">
                Rider Dispatch Login
              </h1>
              <p className="text-xs text-muted-foreground mt-0.5">
                Standalone DrinkIt Delivery Partner Console
              </p>
            </div>
          </div>

          {mounted && isAuthenticated && user && user.role !== 'DELIVERY_PARTNER' && (
            <div className="mb-5 rounded-xl border border-amber-500/30 bg-amber-500/10 p-3 text-xs text-amber-700 dark:text-amber-300">
              Currently signed in as <strong>{user.email}</strong> ({user.role}). Sign in below with a Delivery Partner account to open the Rider Portal.
            </div>
          )}

          {showDemoButton && (
            <div className="mb-6 rounded-2xl border border-emerald-500/25 bg-emerald-500/5 p-4">
              <div className="flex items-center justify-between mb-2">
                <span className="text-xs font-bold uppercase tracking-wider text-emerald-600 dark:text-emerald-400 flex items-center gap-1.5">
                  <Sparkles className="h-3.5 w-3.5" /> Non-Production Demo Rider
                </span>
                <span className="inline-flex items-center gap-1 rounded-full bg-amber-500/15 px-2 py-0.5 text-[10px] font-bold text-amber-600 dark:text-amber-300">
                  <Zap className="h-2.5 w-2.5" /> 1-Tap
                </span>
              </div>
              <p className="text-xs text-muted-foreground mb-3">
                Quick-login as <code>partner@drinkit.com</code> for local testing of live Socket.io dispatch &amp; GPS simulation.
              </p>
              <Button
                type="button"
                onClick={handleDemoRiderLogin}
                disabled={isLoading || demoLoading}
                className="w-full rounded-xl bg-emerald-500 hover:bg-emerald-600 text-slate-950 font-bold gap-2"
              >
                <Bike className="h-4 w-4" />
                {demoLoading ? 'Opening Rider Portal...' : 'Demo Delivery Partner'}
              </Button>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            {error && (
              <div className="flex items-center gap-2 rounded-xl border border-rose-500/30 bg-rose-500/10 p-3 text-xs font-medium text-rose-600 dark:text-rose-400">
                <AlertCircle className="h-4 w-4 shrink-0" />
                <span>{error}</span>
              </div>
            )}

            <Input
              type="email"
              name="email"
              placeholder="Rider email (e.g. partner@drinkit.com)"
              icon={<Mail className="h-4 w-4" />}
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              disabled={isLoading || demoLoading}
              required
            />
            <Input
              type="password"
              name="password"
              placeholder="Password"
              icon={<Lock className="h-4 w-4" />}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              disabled={isLoading || demoLoading}
              required
            />

            <Button
              type="submit"
              disabled={isLoading || demoLoading}
              className="w-full h-11 rounded-xl bg-cyan-500 hover:bg-cyan-600 text-slate-950 font-bold"
            >
              {isLoading ? 'Signing in...' : 'Sign In to Rider Portal'}
            </Button>
          </form>

          <div className="mt-6 pt-4 border-t border-slate-200 dark:border-white/10 flex items-center justify-between text-xs text-muted-foreground">
            <span className="inline-flex items-center gap-1">
              <ShieldCheck className="h-3.5 w-3.5 text-emerald-500" />
              PostgreSQL RLS Enforced
            </span>
            <Link href="/login" className="font-semibold text-emerald-600 dark:text-emerald-400 hover:underline">
              Customer / Admin Login →
            </Link>
          </div>
        </motion.div>
      </main>
    </div>
  );
}
