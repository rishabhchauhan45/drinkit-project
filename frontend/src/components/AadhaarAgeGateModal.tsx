'use client';

import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  ShieldCheck, 
  ShieldAlert, 
  Lock, 
  Smartphone, 
  Calendar, 
  CreditCard, 
  ArrowLeft, 
  CheckCircle2, 
  RotateCw, 
  AlertCircle,
  X,
  ExternalLink,
  Sparkles
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { useDispatch, useSelector } from 'react-redux';
import { updateUserKyc, setAgeVerified } from '@/store/slices/authSlice';
import type { RootState } from '@/store/store';
import { useRouter, usePathname } from 'next/navigation';
import api from '@/lib/api';

interface AadhaarAgeGateModalProps {
  isOpen?: boolean;
  onClose?: () => void;
  onSuccess?: () => void;
  isDismissible?: boolean;
}

export default function AadhaarAgeGateModal({
  isOpen: externalIsOpen,
  onClose,
  onSuccess,
  isDismissible = true
}: AadhaarAgeGateModalProps) {
  const dispatch = useDispatch();
  const router = useRouter();
  const pathname = usePathname();

  const { user, isAuthenticated, isAgeVerified } = useSelector((state: RootState) => state.auth);
  const [mounted, setMounted] = useState(false);

  // If externalIsOpen is provided, use it; otherwise auto-open for unverified logged-in users or when age isn't verified
  const [internalOpen, setInternalOpen] = useState(false);
  const isOpen = externalIsOpen !== undefined ? externalIsOpen : internalOpen;

  // Step state: 'INPUT' | 'OTP' | 'SUCCESS'
  const [step, setStep] = useState<'INPUT' | 'OTP' | 'SUCCESS'>('INPUT');

  // Step 1 Form fields
  const [aadhaarRaw, setAadhaarRaw] = useState('');
  const [mobileRaw, setMobileRaw] = useState('');
  const [dob, setDob] = useState('');

  // Step 2 OTP fields
  const [otp, setOtp] = useState('');
  const [maskedMobile, setMaskedMobile] = useState('');
  const [demoOtp, setDemoOtp] = useState<string | null>(null);
  const [countdown, setCountdown] = useState(30);
  const [canResend, setCanResend] = useState(false);

  // UI state
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [verifiedLast4, setVerifiedLast4] = useState('');

  useEffect(() => {
    setMounted(true);
    // If modal is mounted globally and user is not verified, show age gate
    if (externalIsOpen === undefined) {
      if (!isAgeVerified && (!user || !user.isVerified)) {
        setInternalOpen(true);
      }
    }
  }, [externalIsOpen, isAgeVerified, user]);

  // Autofill mobile from user profile if available
  useEffect(() => {
    if (user?.phone && !mobileRaw) {
      setMobileRaw(user.phone.replace(/\D+/g, '').slice(-10));
    }
  }, [user, mobileRaw]);

  // Countdown timer for OTP resend
  useEffect(() => {
    let timer: NodeJS.Timeout;
    if (step === 'OTP' && countdown > 0) {
      timer = setTimeout(() => setCountdown(c => c - 1), 1000);
    } else if (step === 'OTP' && countdown === 0) {
      setCanResend(true);
    }
    return () => clearTimeout(timer);
  }, [step, countdown]);

  if (!mounted || !isOpen) return null;

  // Live Aadhaar 12-digit formatter: XXXX XXXX XXXX
  const handleAadhaarChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const raw = e.target.value.replace(/\D/g, '').slice(0, 12);
    setAadhaarRaw(raw);
    setError('');
  };

  const formattedAadhaar = aadhaarRaw.replace(/(\d{4})(?=\d)/g, '$1 ').trim();

  // Mobile 10-digit formatter
  const handleMobileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const raw = e.target.value.replace(/\D/g, '').slice(0, 10);
    setMobileRaw(raw);
    setError('');
  };

  // Helper to calculate age in UI for instant validation
  const checkAgeFromDob = (dobString: string): number => {
    const b = new Date(dobString);
    if (isNaN(b.getTime())) return -1;
    const now = new Date();
    let age = now.getFullYear() - b.getFullYear();
    const m = now.getMonth() - b.getMonth();
    if (m < 0 || (m === 0 && now.getDate() < b.getDate())) age--;
    return age;
  };

  // Dispatch OTP
  const handleSendOtp = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    setError('');

    if (!isAuthenticated) {
      setError('Please log in first to verify your Aadhaar age e-KYC.');
      return;
    }

    if (aadhaarRaw.length !== 12) {
      setError('Please enter a complete 12-digit Aadhaar number.');
      return;
    }

    if (mobileRaw.length !== 10) {
      setError('Please enter a valid 10-digit mobile number linked with your Aadhaar.');
      return;
    }

    if (!dob) {
      setError('Please select your Date of Birth.');
      return;
    }

    const calculatedAge = checkAgeFromDob(dob);
    if (calculatedAge < 21) {
      setError('You must be at least 21 years old under State Excise Law to order on DrinkIt.');
      return;
    }

    try {
      setLoading(true);
      const res = await api.post('/auth/aadhaar/send-otp', {
        aadhaarNumber: aadhaarRaw,
        linkedMobile: mobileRaw,
        dob
      });

      if (res.data.success) {
        setMaskedMobile(res.data.maskedMobile || `XXXXXX${mobileRaw.slice(-4)}`);
        setDemoOtp(res.data.demoOtp || '123456');
        setVerifiedLast4(aadhaarRaw.slice(-4));
        setStep('OTP');
        setCountdown(30);
        setCanResend(false);
      } else {
        setError(res.data.message || 'Failed to dispatch Aadhaar OTP.');
      }
    } catch (err: any) {
      setError(
        err.response?.data?.message || 
        err.response?.data?.error || 
        'Could not send OTP. Please check your credentials.'
      );
    } finally {
      setLoading(false);
    }
  };

  // Verify OTP
  const handleVerifyOtp = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    setError('');

    const cleanOtp = otp.trim();
    if (cleanOtp.length !== 6) {
      setError('Please enter the complete 6-digit OTP.');
      return;
    }

    try {
      setLoading(true);
      const res = await api.post('/auth/aadhaar/verify-otp', { otp: cleanOtp });

      if (res.data.success) {
        const updatedUser = res.data.user;
        const last4 = updatedUser?.aadhaarLast4 || verifiedLast4 || aadhaarRaw.slice(-4);
        
        // Update Redux Store & LocalStorage
        dispatch(updateUserKyc({
          isVerified: true,
          aadhaarLast4: last4,
          kycMethod: 'AADHAAR_OTP',
          verifiedAt: new Date().toISOString(),
          age: updatedUser?.age || 21
        }));
        dispatch(setAgeVerified(true));

        setVerifiedLast4(last4);
        setStep('SUCCESS');

        // Allow user to see the success checkmark, then trigger completion
        setTimeout(() => {
          if (onSuccess) onSuccess();
          if (onClose) onClose();
          setInternalOpen(false);
        }, 1800);
      } else {
        setError(res.data.message || 'Verification failed. Incorrect OTP.');
      }
    } catch (err: any) {
      setError(
        err.response?.data?.message || 
        err.response?.data?.error || 
        'OTP Verification failed. Please enter the valid 6-digit OTP.'
      );
    } finally {
      setLoading(false);
    }
  };

  const handleClose = () => {
    if (!isDismissible && !isAgeVerified) {
      // If modal cannot be dismissed without verification, send to safety page
      window.location.href = 'https://google.com';
      return;
    }
    if (onClose) onClose();
    setInternalOpen(false);
  };

  return (
    <AnimatePresence>
      <div className="fixed inset-0 z-[120] flex items-center justify-center p-4">
        {/* Backdrop */}
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={isDismissible ? handleClose : undefined}
          className="absolute inset-0 bg-black/85 backdrop-blur-md"
        />

        {/* Modal Dialog Card */}
        <motion.div
          initial={{ opacity: 0, scale: 0.94, y: 16 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.94, y: 16 }}
          transition={{ type: 'spring', damping: 26, stiffness: 320 }}
          className="relative w-full max-w-lg overflow-hidden rounded-3xl bg-zinc-950 border border-zinc-800 text-white shadow-2xl z-10"
        >
          {/* Top Emerald Brand Stripe */}
          <div className="h-2 bg-gradient-to-r from-emerald-600 via-teal-500 to-emerald-400" />

          {/* Close button if dismissible */}
          {isDismissible && (
            <button
              onClick={handleClose}
              className="absolute top-4 right-4 p-1.5 rounded-full text-zinc-400 hover:text-white hover:bg-zinc-800/80 transition-colors z-20"
              aria-label="Close"
            >
              <X className="w-5 h-5" />
            </button>
          )}

          {/* Header */}
          <div className="px-6 pt-6 pb-4 border-b border-zinc-800/70">
            <div className="flex items-center gap-3">
              <div className="w-12 h-12 rounded-2xl bg-emerald-500/10 border border-emerald-500/20 flex items-center justify-center shrink-0 shadow-inner">
                <ShieldCheck className="w-6 h-6 text-emerald-400" />
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <h2 className="text-lg font-bold text-white tracking-tight">21+ Aadhaar e-KYC Verification</h2>
                  <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-500/15 text-emerald-400 border border-emerald-500/30 uppercase tracking-wider">
                    Govt Excise
                  </span>
                </div>
                <p className="text-xs text-zinc-400 mt-0.5">
                  Mandatory under State Excise Law for legal alcohol delivery
                </p>
              </div>
            </div>
          </div>

          {/* Body Content */}
          <div className="p-6">
            {/* Error Banner */}
            {error && (
              <motion.div 
                initial={{ opacity: 0, y: -6 }}
                animate={{ opacity: 1, y: 0 }}
                className="mb-5 flex items-start gap-2.5 rounded-xl bg-rose-500/10 border border-rose-500/20 p-3 text-xs text-rose-400"
              >
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-rose-400" />
                <span className="leading-relaxed">{error}</span>
              </motion.div>
            )}

            {/* Guest Login Required Prompt */}
            {!isAuthenticated && (
              <div className="rounded-2xl border border-amber-500/30 bg-amber-500/10 p-5 text-center space-y-3 mb-4">
                <div className="w-10 h-10 rounded-full bg-amber-500/20 text-amber-400 mx-auto flex items-center justify-center">
                  <Lock className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-sm font-bold text-white">Log In to Verify Age</h3>
                  <p className="text-xs text-zinc-400 mt-1 max-w-xs mx-auto">
                    Please log into your DrinkIt account to complete your 1-time Aadhaar e-KYC age gate.
                  </p>
                </div>
                <div className="flex gap-2 justify-center pt-1">
                  <Button
                    size="sm"
                    onClick={() => router.push(`/login?redirect=${encodeURIComponent(pathname)}`)}
                    className="bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold px-4"
                  >
                    Log In Now
                  </Button>
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => router.push('/register')}
                    className="border-zinc-700 text-zinc-300 hover:text-white text-xs"
                  >
                    Create Account
                  </Button>
                </div>
              </div>
            )}

            {/* STEP 1: AADHAAR & MOBILE INPUT */}
            {isAuthenticated && step === 'INPUT' && (
              <form onSubmit={handleSendOtp} className="space-y-4">
                {/* Aadhaar Input */}
                <div className="space-y-1.5">
                  <label className="text-xs font-medium text-zinc-300 flex items-center justify-between">
                    <span className="flex items-center gap-1.5">
                      <CreditCard className="w-3.5 h-3.5 text-emerald-400" />
                      12-Digit Aadhaar Number
                    </span>
                    <span className="text-[11px] text-zinc-500 tabular-nums">
                      {aadhaarRaw.length}/12
                    </span>
                  </label>
                  <Input
                    type="text"
                    inputMode="numeric"
                    placeholder="XXXX XXXX XXXX"
                    value={formattedAadhaar}
                    onChange={handleAadhaarChange}
                    className="bg-zinc-900 border-zinc-800 text-white font-mono tracking-wider text-sm placeholder:text-zinc-600 focus-visible:ring-emerald-500"
                    autoFocus
                  />
                </div>

                {/* Mobile Input */}
                <div className="space-y-1.5">
                  <label className="text-xs font-medium text-zinc-300 flex items-center justify-between">
                    <span className="flex items-center gap-1.5">
                      <Smartphone className="w-3.5 h-3.5 text-emerald-400" />
                      Aadhaar-Linked Mobile
                    </span>
                    <span className="text-[11px] text-zinc-500 tabular-nums">
                      {mobileRaw.length}/10
                    </span>
                  </label>
                  <div className="relative flex rounded-md">
                    <span className="inline-flex items-center px-3 rounded-l-md border border-r-0 border-zinc-800 bg-zinc-900 text-xs font-mono text-zinc-400">
                      +91
                    </span>
                    <Input
                      type="tel"
                      inputMode="numeric"
                      placeholder="98765 43210"
                      value={mobileRaw}
                      onChange={handleMobileChange}
                      className="rounded-l-none bg-zinc-900 border-zinc-800 text-white font-mono text-sm placeholder:text-zinc-600 focus-visible:ring-emerald-500"
                    />
                  </div>
                </div>

                {/* Date of Birth */}
                <div className="space-y-1.5">
                  <label className="text-xs font-medium text-zinc-300 flex items-center justify-between">
                    <span className="flex items-center gap-1.5">
                      <Calendar className="w-3.5 h-3.5 text-emerald-400" />
                      Date of Birth (As per Aadhaar)
                    </span>
                    <span className="text-[10px] text-emerald-400 font-semibold">Min 21 Yrs</span>
                  </label>
                  <Input
                    type="date"
                    value={dob}
                    max={new Date(new Date().setFullYear(new Date().getFullYear() - 21)).toISOString().split('T')[0]}
                    onChange={(e) => {
                      setDob(e.target.value);
                      setError('');
                    }}
                    className="bg-zinc-900 border-zinc-800 text-white text-sm focus-visible:ring-emerald-500 [color-scheme:dark]"
                  />
                </div>

                {/* Submit Action */}
                <Button
                  type="submit"
                  disabled={loading || aadhaarRaw.length !== 12 || mobileRaw.length !== 10 || !dob}
                  className="w-full mt-2 bg-emerald-600 hover:bg-emerald-500 text-white font-semibold py-2.5 rounded-xl shadow-lg shadow-emerald-950 transition-all flex items-center justify-center gap-2"
                >
                  {loading ? (
                    <>
                      <RotateCw className="w-4 h-4 animate-spin" />
                      <span>Requesting OTP from UIDAI...</span>
                    </>
                  ) : (
                    <>
                      <span>Send OTP to Linked Mobile</span>
                      <Smartphone className="w-4 h-4" />
                    </>
                  )}
                </Button>
              </form>
            )}

            {/* STEP 2: OTP VERIFICATION */}
            {isAuthenticated && step === 'OTP' && (
              <form onSubmit={handleVerifyOtp} className="space-y-5">
                <div className="text-center space-y-1">
                  <p className="text-xs text-zinc-400">
                    Enter the 6-digit verification code sent to
                  </p>
                  <p className="text-sm font-mono font-bold text-emerald-400 tracking-wider">
                    {maskedMobile}
                  </p>
                </div>

                {/* Demo Mode Helper Badge */}
                {demoOtp && (
                  <div className="mx-auto max-w-xs rounded-xl bg-amber-500/10 border border-amber-500/25 p-2 text-center flex items-center justify-center gap-1.5 text-[11px] text-amber-300">
                    <Sparkles className="w-3.5 h-3.5 text-amber-400 shrink-0" />
                    <span>Demo Mode: Use test OTP <strong>{demoOtp}</strong></span>
                  </div>
                )}

                {/* 6-Digit OTP Input */}
                <div className="space-y-2">
                  <Input
                    type="text"
                    inputMode="numeric"
                    maxLength={6}
                    value={otp}
                    onChange={(e) => {
                      const val = e.target.value.replace(/\D/g, '').slice(0, 6);
                      setOtp(val);
                      setError('');
                    }}
                    placeholder="••••••"
                    className="text-center font-mono text-2xl tracking-[0.5em] bg-zinc-900 border-zinc-800 text-white h-12 focus-visible:ring-emerald-500"
                    autoFocus
                  />
                </div>

                {/* Countdown & Resend */}
                <div className="flex items-center justify-between text-xs text-zinc-400">
                  <button
                    type="button"
                    onClick={() => {
                      setStep('INPUT');
                      setError('');
                    }}
                    className="flex items-center gap-1 hover:text-white transition-colors"
                  >
                    <ArrowLeft className="w-3.5 h-3.5" />
                    <span>Change Aadhaar / Mobile</span>
                  </button>

                  {canResend ? (
                    <button
                      type="button"
                      onClick={() => handleSendOtp()}
                      disabled={loading}
                      className="text-emerald-400 font-semibold hover:underline flex items-center gap-1"
                    >
                      <RotateCw className="w-3 h-3" />
                      Resend OTP
                    </button>
                  ) : (
                    <span className="tabular-nums text-zinc-500">
                      Resend OTP in {countdown}s
                    </span>
                  )}
                </div>

                {/* Verify Button */}
                <Button
                  type="submit"
                  disabled={loading || otp.length !== 6}
                  className="w-full bg-emerald-600 hover:bg-emerald-500 text-white font-semibold py-2.5 rounded-xl shadow-lg shadow-emerald-950 transition-all flex items-center justify-center gap-2"
                >
                  {loading ? (
                    <>
                      <RotateCw className="w-4 h-4 animate-spin" />
                      <span>Verifying Aadhaar e-KYC...</span>
                    </>
                  ) : (
                    <>
                      <ShieldCheck className="w-4 h-4" />
                      <span>Verify OTP & Unlock (21+)</span>
                    </>
                  )}
                </Button>
              </form>
            )}

            {/* STEP 3: SUCCESS CELEBRATION */}
            {step === 'SUCCESS' && (
              <motion.div
                initial={{ opacity: 0, scale: 0.9 }}
                animate={{ opacity: 1, scale: 1 }}
                className="py-6 text-center space-y-4"
              >
                <div className="w-16 h-16 rounded-full bg-emerald-500/15 border-2 border-emerald-400 text-emerald-400 mx-auto flex items-center justify-center shadow-lg shadow-emerald-950/50">
                  <CheckCircle2 className="w-10 h-10 animate-pulse text-emerald-400" />
                </div>
                <div>
                  <h3 className="text-xl font-bold text-white">Age Verified (21+)</h3>
                  <p className="text-xs text-zinc-400 mt-1 max-w-xs mx-auto">
                    Your Aadhaar e-KYC has been authenticated and approved under State Excise Law.
                  </p>
                </div>
                <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-emerald-950/80 border border-emerald-500/40 text-xs font-mono text-emerald-300">
                  <ShieldCheck className="w-3.5 h-3.5 text-emerald-400" />
                  <span>Aadhaar Verified (XXXX-XXXX-{verifiedLast4})</span>
                </div>
              </motion.div>
            )}
          </div>

          {/* Privacy Compliance Footer */}
          <div className="px-6 py-3.5 bg-zinc-900/60 border-t border-zinc-800/80 flex items-center gap-2 text-[11px] text-zinc-400">
            <Lock className="w-3.5 h-3.5 text-emerald-500 shrink-0" />
            <p className="leading-tight">
              <strong>UIDAI Privacy Compliant:</strong> Full 12-digit Aadhaar is never saved. Only masked last 4 digits (XXXX-XXXX-{verifiedLast4 || '••••'}) are retained for compliance audits.
            </p>
          </div>
        </motion.div>
      </div>
    </AnimatePresence>
  );
}
