'use client';

import { useState, Suspense } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { useDispatch, useSelector } from 'react-redux';
import { setAgeVerified, updateUserKyc } from '@/store/slices/authSlice';
import { RootState } from '@/store/store';
import api from '@/lib/api';
import { Camera, Upload, AlertCircle, CheckCircle2, ShieldCheck, CreditCard, Sparkles } from 'lucide-react';
import AadhaarAgeGateModal from '@/components/AadhaarAgeGateModal';

function AgeVerificationContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const returnUrl = searchParams.get('returnUrl') || '/';

  const [activeTab, setActiveTab] = useState<'AADHAAR' | 'UPLOAD'>('AADHAAR');
  const [showAadhaarModal, setShowAadhaarModal] = useState(false);

  // Manual Upload State
  const [idFile, setIdFile] = useState<File | null>(null);
  const [selfieFile, setSelfieFile] = useState<File | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState(false);
  
  const dispatch = useDispatch();

  const handleVerifyUpload = async () => {
    if (!idFile || !selfieFile) {
      setError('Please upload both your ID and a selfie to verify your age.');
      return;
    }

    setLoading(true);
    setError('');

    try {
      const formData = new FormData();
      formData.append('idImage', idFile);
      formData.append('selfieImage', selfieFile);

      const response = await api.post('/ai/verify-age', formData, {
        headers: {
          'Content-Type': 'multipart/form-data'
        }
      });

      if (response.data.data?.verified) {
        setSuccess(true);
        dispatch(updateUserKyc({
          isVerified: true,
          kycMethod: 'AADHAAR_IMAGE',
          age: response.data.data.age || 21
        }));
        dispatch(setAgeVerified(true));
        setTimeout(() => {
          router.push(returnUrl);
        }, 1500);
      } else {
        setError(response.data.data?.reason || 'Verification failed. Please try with clear photos or use Aadhaar OTP.');
      }
    } catch (err: any) {
      setError(err.response?.data?.error || 'An error occurred during verification.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex min-h-[calc(100vh-16rem)] items-center justify-center p-4">
      <Card className="w-full max-w-xl border-emerald-500/20 bg-zinc-950 text-white shadow-2xl">
        <CardHeader className="space-y-1 text-center border-b border-zinc-800/80 pb-6">
          <div className="mx-auto w-12 h-12 rounded-2xl bg-emerald-500/10 border border-emerald-500/30 flex items-center justify-center mb-2">
            <ShieldCheck className="w-6 h-6 text-emerald-400" />
          </div>
          <CardTitle className="text-2xl font-bold text-white flex items-center justify-center gap-2">
            <span>Excise Age Verification (21+)</span>
          </CardTitle>
          <CardDescription className="text-zinc-400 text-xs max-w-md mx-auto">
            Under State Excise Law, alcohol delivery requires mandatory government age authentication before order placement.
          </CardDescription>

          {/* Verification Method Switcher */}
          <div className="flex rounded-xl bg-zinc-900 p-1 border border-zinc-800 max-w-sm mx-auto mt-4">
            <button
              onClick={() => setActiveTab('AADHAAR')}
              className={`flex-1 py-1.5 px-3 rounded-lg text-xs font-semibold flex items-center justify-center gap-1.5 transition-all ${
                activeTab === 'AADHAAR'
                  ? 'bg-emerald-600 text-white shadow'
                  : 'text-zinc-400 hover:text-white'
              }`}
            >
              <CreditCard className="w-3.5 h-3.5" />
              <span>Aadhaar e-KYC (Instant)</span>
            </button>
            <button
              onClick={() => setActiveTab('UPLOAD')}
              className={`flex-1 py-1.5 px-3 rounded-lg text-xs font-semibold flex items-center justify-center gap-1.5 transition-all ${
                activeTab === 'UPLOAD'
                  ? 'bg-emerald-600 text-white shadow'
                  : 'text-zinc-400 hover:text-white'
              }`}
            >
              <Upload className="w-3.5 h-3.5" />
              <span>Photo ID Upload</span>
            </button>
          </div>
        </CardHeader>

        <CardContent className="space-y-6 pt-6">
          {error && (
            <div className="flex items-center gap-2 rounded-xl bg-rose-500/10 border border-rose-500/20 p-3 text-xs text-rose-400">
              <AlertCircle className="h-4 w-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          {success && (
            <div className="flex items-center gap-2 rounded-xl bg-emerald-500/10 border border-emerald-500/20 p-3 text-xs text-emerald-400">
              <CheckCircle2 className="h-4 w-4 shrink-0" />
              <span>Age Verification Successful! Returning to checkout...</span>
            </div>
          )}

          {/* TAB 1: Aadhaar e-KYC Trigger */}
          {activeTab === 'AADHAAR' && (
            <div className="space-y-5 py-2 text-center">
              <div className="rounded-2xl border border-emerald-500/20 bg-emerald-500/5 p-6 space-y-3">
                <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 text-xs font-semibold">
                  <Sparkles className="w-3.5 h-3.5" />
                  Recommended • Verified in 60 seconds
                </div>
                <h3 className="text-base font-bold text-white">Instant UIDAI Aadhaar Verification</h3>
                <p className="text-xs text-zinc-400 max-w-sm mx-auto leading-relaxed">
                  Enter your 12-digit Aadhaar & verify via 6-digit OTP sent to your linked mobile number. Full Aadhaar is never saved for your privacy.
                </p>
                <div className="pt-2">
                  <Button
                    onClick={() => setShowAadhaarModal(true)}
                    className="w-full bg-emerald-600 hover:bg-emerald-500 text-white font-semibold py-2.5 rounded-xl shadow-lg shadow-emerald-950"
                  >
                    Open Aadhaar e-KYC Portal
                  </Button>
                </div>
              </div>

              <div className="text-[11px] text-zinc-500 flex items-center justify-center gap-1.5">
                <span>🔒 UIDAI Compliant Privacy Architecture</span>
              </div>
            </div>
          )}

          {/* TAB 2: Photo ID Manual Upload */}
          {activeTab === 'UPLOAD' && (
            <div className="space-y-4">
              <div className="grid gap-4 md:grid-cols-2">
                {/* ID Upload */}
                <div className="flex flex-col items-center justify-center gap-2 rounded-xl border border-dashed border-zinc-800 p-6 bg-zinc-900/40 hover:bg-zinc-900 transition-colors">
                  <Upload className="h-7 w-7 text-zinc-400" />
                  <p className="text-xs font-semibold text-white">Government Photo ID</p>
                  <p className="text-center text-[10px] text-zinc-400">Driver's License, Passport, or Voter ID</p>
                  <label className="mt-2 cursor-pointer rounded-lg bg-zinc-800 hover:bg-zinc-700 px-3 py-1 text-xs font-medium text-zinc-200">
                    Choose File
                    <input 
                      type="file" 
                      className="hidden" 
                      accept="image/*"
                      onChange={(e) => setIdFile(e.target.files?.[0] || null)}
                    />
                  </label>
                  {idFile && <span className="mt-2 text-[11px] text-emerald-400 truncate max-w-full">{idFile.name}</span>}
                </div>

                {/* Selfie Upload */}
                <div className="flex flex-col items-center justify-center gap-2 rounded-xl border border-dashed border-zinc-800 p-6 bg-zinc-900/40 hover:bg-zinc-900 transition-colors">
                  <Camera className="h-7 w-7 text-zinc-400" />
                  <p className="text-xs font-semibold text-white">Live Selfie Photo</p>
                  <p className="text-center text-[10px] text-zinc-400">Take a quick photo to verify facial match</p>
                  <label className="mt-2 cursor-pointer rounded-lg bg-zinc-800 hover:bg-zinc-700 px-3 py-1 text-xs font-medium text-zinc-200">
                    Choose File
                    <input 
                      type="file" 
                      className="hidden" 
                      accept="image/*"
                      onChange={(e) => setSelfieFile(e.target.files?.[0] || null)}
                    />
                  </label>
                  {selfieFile && <span className="mt-2 text-[11px] text-emerald-400 truncate max-w-full">{selfieFile.name}</span>}
                </div>
              </div>

              <Button 
                className="w-full bg-emerald-600 hover:bg-emerald-500 text-white font-semibold py-2.5 rounded-xl shadow-lg shadow-emerald-950 mt-2" 
                onClick={handleVerifyUpload} 
                disabled={loading || success || !idFile || !selfieFile}
              >
                {loading ? 'Analyzing ID & Facial Match...' : 'Verify Government ID'}
              </Button>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Aadhaar Modal Trigger */}
      <AadhaarAgeGateModal
        isOpen={showAadhaarModal}
        onClose={() => setShowAadhaarModal(false)}
        onSuccess={() => {
          setShowAadhaarModal(false);
          router.push(returnUrl);
        }}
      />
    </div>
  );
}

export default function AgeVerificationPage() {
  return (
    <Suspense fallback={
      <div className="flex min-h-[calc(100vh-16rem)] items-center justify-center p-4">
        <div className="h-8 w-8 animate-spin rounded-full border-4 border-emerald-500 border-t-transparent" />
      </div>
    }>
      <AgeVerificationContent />
    </Suspense>
  );
}
