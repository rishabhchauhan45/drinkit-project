'use client';

import { useState } from 'react';
import { User, Phone, Mail, Calendar, ShieldCheck, ShieldAlert } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { useAuth } from '@/hooks/useAuth';
import { Avatar } from '@/components/ui/avatar';
import AadhaarAgeGateModal from '@/components/AadhaarAgeGateModal';

export default function ProfilePage() {
  const { user } = useAuth();
  const [showAadhaarModal, setShowAadhaarModal] = useState(false);

  return (
    <div className="space-y-6 max-w-3xl">
      <h1 className="text-2xl font-bold">My Profile</h1>
      
      <Card>
        <CardContent className="p-8">
          <div className="flex flex-col sm:flex-row items-center sm:items-start gap-6">
            <Avatar 
              src={`https://api.dicebear.com/7.x/initials/svg?seed=${user?.name}`}
              fallback={user?.name || 'U'}
              className="h-24 w-24 shrink-0 shadow-soft-sm"
            />
            <div className="text-center sm:text-left flex-1">
              <h2 className="text-2xl font-bold">{user?.name}</h2>
              <p className="text-muted-foreground">{user?.email}</p>
              
              <div className="mt-4 flex flex-wrap items-center justify-center sm:justify-start gap-3">
                {user?.isVerified ? (
                  <div className="inline-flex items-center gap-1.5 rounded-full bg-emerald-500/10 border border-emerald-500/30 px-3 py-1 text-xs font-semibold text-emerald-600">
                    <ShieldCheck className="h-4 w-4 text-emerald-600" />
                    {user?.aadhaarLast4 ? `Aadhaar Verified (XXXX-${user.aadhaarLast4})` : 'Aadhaar Verified (21+)'}
                  </div>
                ) : (
                  <button 
                    onClick={() => setShowAadhaarModal(true)}
                    className="inline-flex items-center gap-1.5 rounded-full bg-amber-500/10 border border-amber-500/30 px-3 py-1 text-xs font-semibold text-amber-600 hover:bg-amber-500/20 transition-all cursor-pointer shadow-sm"
                  >
                    <ShieldAlert className="h-4 w-4 text-amber-600" />
                    Verify 21+ Aadhaar e-KYC
                  </button>
                )}
                <div className="inline-flex items-center gap-1.5 rounded-full bg-amber-500/15 border border-amber-500/25 px-3 py-1 text-xs font-medium text-amber-700 dark:text-amber-300">
                  <User className="h-4 w-4" />
                  {user?.role === 'ADMIN' ? 'Admin Account' : 'Member'}
                </div>
              </div>
            </div>
            <Button variant="outline">Edit Avatar</Button>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader className="border-b px-8 py-5">
          <CardTitle className="text-lg">Personal Information</CardTitle>
        </CardHeader>
        <CardContent className="p-8 space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="space-y-2">
              <label className="text-sm font-medium text-muted-foreground">Full Name</label>
              <Input 
                value={user?.name} 
                icon={<User className="h-4 w-4" />} 
                readOnly
              />
            </div>
            <div className="space-y-2">
              <label className="text-sm font-medium text-muted-foreground">Email Address</label>
              <Input 
                value={user?.email} 
                icon={<Mail className="h-4 w-4" />} 
                readOnly
              />
            </div>
            <div className="space-y-2">
              <label className="text-sm font-medium text-muted-foreground">Phone Number</label>
              <Input 
                value={user?.phone} 
                icon={<Phone className="h-4 w-4" />} 
                readOnly
              />
            </div>
            <div className="space-y-2">
              <label className="text-sm font-medium text-muted-foreground">Excise Verified Age</label>
              <Input 
                value={user?.age ? `${user.age} Years (21+ Verified)` : '21+ Required'} 
                icon={<Calendar className="h-4 w-4" />} 
                readOnly
                disabled
              />
            </div>
          </div>

          <div className="flex justify-end pt-4 border-t">
            <Button>Save Changes</Button>
          </div>
        </CardContent>
      </Card>

      <AadhaarAgeGateModal 
        isOpen={showAadhaarModal} 
        onClose={() => setShowAadhaarModal(false)}
        onSuccess={() => setShowAadhaarModal(false)}
      />
    </div>
  );
}
