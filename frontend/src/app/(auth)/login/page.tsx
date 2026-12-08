'use client';

import { useState, Suspense } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { useDispatch } from 'react-redux';
import { motion } from 'framer-motion';
import { Mail, Lock, AlertCircle, Sparkles, User, ShieldCheck, Bike, Zap } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { useAuth } from '@/hooks/useAuth';
import { setCredentials, setAgeVerified } from '@/store/slices/authSlice';

const DEMO_ACCOUNTS = {
  user: {
    id: 'demo-user-001',
    name: 'Aarav Mehta (Demo User)',
    email: 'customer@drinkit.com',
    phone: '+91 98765 43210',
    role: 'USER',
    age: 26,
    isVerified: true,
    aadhaarLast4: '8899',
    kycMethod: 'AADHAAR_OTP',
  },
  admin: {
    id: 'demo-admin-001',
    name: 'Rishabh Chauhan (Demo Admin)',
    email: 'admin@drinkit.com',
    phone: '+91 98765 00001',
    role: 'ADMIN',
    age: 28,
    isVerified: true,
    aadhaarLast4: '4421',
    kycMethod: 'AADHAAR_OTP',
  },
  partner: {
    id: 'demo-partner-001',
    name: 'Vikram Singh (Partner)',
    email: 'partner@drinkit.com',
    phone: '+91 98765 99999',
    role: 'DELIVERY_PARTNER',
    age: 25,
    isVerified: true,
  },
};

function LoginForm() {
  const router = useRouter();
  const dispatch = useDispatch();
  const searchParams = useSearchParams();
  const { login, isLoading } = useAuth();
  const [error, setError] = useState('');
  const [demoNotice, setDemoNotice] = useState('');
  const [demoLoading, setDemoLoading] = useState<string | null>(null);

  const [formData, setFormData] = useState({
    email: '',
    password: '',
  });

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
    setError('');
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.email || !formData.password) {
      setError('Please fill in all fields');
      return;
    }

    try {
      await login(formData);
      const returnUrl = searchParams.get('returnUrl') || '/';
      router.push(returnUrl);
    } catch (err: any) {
      setError(
        err.response?.data?.error ||
          err.response?.data?.message ||
          'Failed to sign in. Please check your credentials.'
      );
    }
  };

  const handleDemoLogin = async (
    roleKey: 'user' | 'admin' | 'partner',
    targetPath: string
  ) => {
    const account = DEMO_ACCOUNTS[roleKey];
    setError('');
    setDemoNotice('');
    setFormData({ email: account.email, password: 'Password@123' });
    setDemoLoading(roleKey);

    try {
      await login({ email: account.email, password: 'Password@123' });
      dispatch(setAgeVerified(true));
      router.push(targetPath);
    } catch {
      // Seamless fallback mock session if backend is offline or unseeded for recruiter evaluation
      dispatch(
        setCredentials({
          user: account,
          token: `demo-recruiter-${roleKey}-session-token`,
        })
      );
      dispatch(setAgeVerified(true));
      setDemoNotice(`Activated instant ${roleKey.toUpperCase()} demo session.`);
      router.push(targetPath);
    } finally {
      setDemoLoading(null);
    }
  };

  return (
    <>
      <div className="mb-7 space-y-2">
        <h1 className="text-3xl font-extrabold tracking-tight text-foreground">Welcome back</h1>
        <p className="text-sm text-muted-foreground">
          Enter your credentials or use 1-click recruiter demo access
        </p>
      </div>

      {/* One-Click Recruiter Demo Access */}
      <motion.div
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        className="mb-6 rounded-2xl border border-emerald-500/25 bg-emerald-500/5 dark:bg-[#111827] p-4 shadow-soft-sm"
      >
        <div className="flex items-center justify-between mb-3">
          <span className="text-xs font-bold uppercase tracking-wider text-emerald-600 dark:text-emerald-400 flex items-center gap-1.5">
            <Sparkles className="w-3.5 h-3.5" /> Recruiter Demo Access
          </span>
          <span className="inline-flex items-center gap-1 rounded-full bg-amber-500/15 border border-amber-500/25 px-2 py-0.5 text-[10px] font-bold text-amber-600 dark:text-amber-300">
            <Zap className="w-2.5 h-2.5" /> No OTP Wait
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 mb-2.5">
          <motion.button
            type="button"
            whileHover={{ y: -2 }}
            whileTap={{ scale: 0.97 }}
            disabled={isLoading || !!demoLoading}
            onClick={() => handleDemoLogin('user', '/')}
            className="flex items-center gap-3 p-3 rounded-xl bg-white dark:bg-[#090D16] border border-slate-200 dark:border-white/10 hover:border-emerald-500/50 transition text-left group disabled:opacity-50"
          >
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-emerald-500/15 text-emerald-500">
              <User className="w-4 h-4 group-hover:scale-110 transition-transform" />
            </div>
            <div className="min-w-0">
              <p className="text-xs font-bold text-foreground">
                {demoLoading === 'user' ? 'Signing in...' : 'Demo User Login'}
              </p>
              <p className="text-[10px] text-muted-foreground truncate">21+ KYC Verified Storefront</p>
            </div>
          </motion.button>

          <motion.button
            type="button"
            whileHover={{ y: -2 }}
            whileTap={{ scale: 0.97 }}
            disabled={isLoading || !!demoLoading}
            onClick={() => handleDemoLogin('admin', '/admin')}
            className="flex items-center gap-3 p-3 rounded-xl bg-white dark:bg-[#090D16] border border-slate-200 dark:border-white/10 hover:border-cyan-500/50 transition text-left group disabled:opacity-50"
          >
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-cyan-500/15 text-cyan-500">
              <ShieldCheck className="w-4 h-4 group-hover:scale-110 transition-transform" />
            </div>
            <div className="min-w-0">
              <p className="text-xs font-bold text-foreground">
                {demoLoading === 'admin' ? 'Signing in...' : 'Demo Admin Login'}
              </p>
              <p className="text-[10px] text-muted-foreground truncate">Analytics, Orders & Stock</p>
            </div>
          </motion.button>
        </div>

        <motion.button
          type="button"
          whileTap={{ scale: 0.98 }}
          disabled={isLoading || !!demoLoading}
          onClick={() => handleDemoLogin('partner', '/delivery')}
          className="w-full flex items-center justify-center gap-2 py-2 px-3 rounded-xl bg-slate-100 dark:bg-white/5 border border-slate-200 dark:border-white/10 hover:border-amber-500/40 text-xs font-semibold text-foreground transition disabled:opacity-50"
        >
          <Bike className="w-3.5 h-3.5 text-amber-500" />
          <span>{demoLoading === 'partner' ? 'Launching Partner Portal...' : 'Demo Delivery Partner (Live GPS Fleet)'}</span>
        </motion.button>
      </motion.div>

      <form onSubmit={handleSubmit} className="space-y-5">
        {error && (
          <div className="flex items-center gap-2 rounded-xl bg-destructive/10 border border-destructive/20 p-3 text-sm text-destructive">
            <AlertCircle className="h-4 w-4 shrink-0" />
            {error}
          </div>
        )}
        {demoNotice && (
          <div className="flex items-center gap-2 rounded-xl bg-emerald-500/10 border border-emerald-500/20 p-3 text-xs font-semibold text-emerald-600 dark:text-emerald-400">
            <Sparkles className="h-4 w-4 shrink-0" />
            {demoNotice}
          </div>
        )}

        <div className="space-y-4">
          <Input
            name="email"
            type="email"
            placeholder="Email address"
            icon={<Mail className="h-4 w-4" />}
            value={formData.email}
            onChange={handleChange}
            disabled={isLoading || !!demoLoading}
            required
          />
          <div>
            <Input
              name="password"
              type="password"
              placeholder="Password"
              icon={<Lock className="h-4 w-4" />}
              value={formData.password}
              onChange={handleChange}
              disabled={isLoading || !!demoLoading}
              required
            />
            <div className="mt-2 text-right">
              <Link
                href="/forgot-password"
                className="text-xs font-medium text-emerald-600 dark:text-emerald-400 hover:underline"
              >
                Forgot password?
              </Link>
            </div>
          </div>
        </div>

        <Button
          type="submit"
          className="w-full h-12 text-base font-bold rounded-xl bg-emerald-500 hover:bg-emerald-600 text-slate-950 shadow-soft-sm"
          isLoading={isLoading || !!demoLoading}
        >
          Sign In
        </Button>
      </form>

      <div className="mt-8 text-center text-sm">
        <span className="text-muted-foreground">Don&apos;t have an account? </span>
        <Link href="/register" className="font-semibold text-emerald-600 dark:text-emerald-400 hover:underline">
          Create one now
        </Link>
      </div>
    </>
  );
}

export default function LoginPage() {
  return (
    <Suspense fallback={<div className="flex justify-center p-8">Loading...</div>}>
      <LoginForm />
    </Suspense>
  );
}
