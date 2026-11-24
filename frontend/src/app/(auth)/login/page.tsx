'use client';

import { useState, Suspense } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { Mail, Lock, AlertCircle, Sparkles, User, ShieldCheck, Bike } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { useAuth } from '@/hooks/useAuth';

function LoginForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { login, isLoading } = useAuth();
  const [error, setError] = useState('');
  const [demoLoading, setDemoLoading] = useState<string | null>(null);
  
  const [formData, setFormData] = useState({
    email: '',
    password: '',
  });

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
    setError(''); // clear error on type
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
      setError(err.response?.data?.error || err.response?.data?.message || 'Failed to sign in. Please check your credentials.');
    }
  };

  const handleDemoLogin = async (email: string, pass: string, targetPath: string) => {
    setError('');
    setFormData({ email, password: pass });
    setDemoLoading(email);
    try {
      await login({ email, password: pass });
      router.push(targetPath);
    } catch (err: any) {
      setError(err.response?.data?.error || err.response?.data?.message || 'Demo sign in failed. Please verify seed data is populated.');
    } finally {
      setDemoLoading(null);
    }
  };

  return (
    <>
      <div className="mb-8 space-y-2">
        <h1 className="text-3xl font-bold tracking-tight">Welcome back</h1>
        <p className="text-sm text-muted-foreground">
          Enter your credentials to access your DrinkIt account
        </p>
      </div>

      {/* Recruiter / Quick 1-Click Demo Login Bar */}
      <div className="mb-6 rounded-xl border border-amber-500/20 bg-amber-500/5 p-4">
        <div className="flex items-center justify-between mb-3">
          <span className="text-xs font-semibold uppercase tracking-wider text-amber-500 flex items-center gap-1.5">
            <Sparkles className="w-3.5 h-3.5" /> 1-Click Demo Login
          </span>
          <span className="text-[11px] text-zinc-400 font-medium">Recruiter Ready</span>
        </div>
        <div className="grid grid-cols-3 gap-2">
          <button
            type="button"
            disabled={isLoading || !!demoLoading}
            onClick={() => handleDemoLogin('customer@drinkit.com', 'Password@123', '/')}
            className="flex flex-col items-center justify-center p-2.5 rounded-lg bg-zinc-900 border border-zinc-800 hover:border-amber-500/50 hover:bg-zinc-800/80 transition text-center group disabled:opacity-50"
          >
            <User className="w-4 h-4 text-amber-400 mb-1 group-hover:scale-110 transition" />
            <span className="text-xs font-semibold text-zinc-200">Customer</span>
            <span className="text-[10px] text-zinc-500">KYC Verified</span>
          </button>
          <button
            type="button"
            disabled={isLoading || !!demoLoading}
            onClick={() => handleDemoLogin('admin@drinkit.com', 'Password@123', '/admin')}
            className="flex flex-col items-center justify-center p-2.5 rounded-lg bg-zinc-900 border border-zinc-800 hover:border-purple-500/50 hover:bg-zinc-800/80 transition text-center group disabled:opacity-50"
          >
            <ShieldCheck className="w-4 h-4 text-purple-400 mb-1 group-hover:scale-110 transition" />
            <span className="text-xs font-semibold text-zinc-200">Admin</span>
            <span className="text-[10px] text-zinc-500">BI Analytics</span>
          </button>
          <button
            type="button"
            disabled={isLoading || !!demoLoading}
            onClick={() => handleDemoLogin('partner@drinkit.com', 'Password@123', '/delivery')}
            className="flex flex-col items-center justify-center p-2.5 rounded-lg bg-zinc-900 border border-zinc-800 hover:border-emerald-500/50 hover:bg-zinc-800/80 transition text-center group disabled:opacity-50"
          >
            <Bike className="w-4 h-4 text-emerald-400 mb-1 group-hover:scale-110 transition" />
            <span className="text-xs font-semibold text-zinc-200">Partner</span>
            <span className="text-[10px] text-zinc-500">Live GPS</span>
          </button>
        </div>
      </div>

      <form onSubmit={handleSubmit} className="space-y-5">
        {error && (
          <div className="flex items-center gap-2 rounded-lg bg-destructive/10 p-3 text-sm text-destructive">
            <AlertCircle className="h-4 w-4" />
            {error}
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
                className="text-xs font-medium text-primary hover:underline"
              >
                Forgot password?
              </Link>
            </div>
          </div>
        </div>

        <Button 
          type="submit" 
          className="w-full h-12 text-base shadow-soft-sm" 
          isLoading={isLoading || !!demoLoading}
        >
          Sign In
        </Button>
      </form>

      <div className="mt-8 text-center text-sm">
        <span className="text-muted-foreground">Don't have an account? </span>
        <Link href="/register" className="font-semibold text-primary hover:underline">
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
