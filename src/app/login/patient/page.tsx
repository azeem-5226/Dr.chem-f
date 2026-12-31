'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { toast } from 'sonner';
import { Smartphone, ShieldCheck } from 'lucide-react';
import { apiFetch, ApiError } from '@/lib/api';
import { AuthUser, useAuth } from '@/components/providers';
import { Button, Card, Input, Label } from '@/components/ui/primitives';

export default function PatientLoginPage() {
  const router = useRouter();
  const { setUser } = useAuth();
  const [phone, setPhone] = useState('');
  const [otpSent, setOtpSent] = useState(false);
  const [otp, setOtp] = useState('');
  const [devOtp, setDevOtp] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const handleSendOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      const res = await apiFetch<{ devOtp?: string }>('/auth/otp/send', {
        method: 'POST',
        body: JSON.stringify({ phone, purpose: 'patient_login' }),
      });
      setOtpSent(true);
      if (res.devOtp) setDevOtp(res.devOtp);
      toast.success('OTP sent to your mobile number');
    } catch (err) {
      toast.error(err instanceof ApiError ? err.message : 'Failed to send OTP');
    } finally {
      setLoading(false);
    }
  };

  const handleVerify = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      const res = await apiFetch<{ user: AuthUser }>('/auth/otp/verify', {
        method: 'POST',
        body: JSON.stringify({ phone, purpose: 'patient_login', code: otp }),
      });
      setUser(res.user);
      toast.success('Welcome to your Patient Portal');
      router.push('/dashboard/patient');
    } catch (err) {
      toast.error(err instanceof ApiError ? err.message : 'Invalid OTP');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="mx-auto max-w-md px-4 py-16">
      <Card className="p-6 sm:p-8 space-y-6">
        <div className="flex items-center gap-3">
          <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#0F766E]/10 text-[#0F766E]">
            <Smartphone className="h-5 w-5" />
          </div>
          <div>
            <h1 className="text-xl font-bold text-[#0F172A]">Patient Portal Login</h1>
            <p className="text-xs text-slate-500">Sign in securely using your mobile OTP</p>
          </div>
        </div>

        {!otpSent ? (
          <form onSubmit={handleSendOtp} className="space-y-4">
            <div>
              <Label htmlFor="phone">Mobile Number</Label>
              <Input
                id="phone"
                type="tel"
                placeholder="9876543210"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                required
              />
            </div>
            <Button type="submit" size="lg" className="w-full" disabled={loading}>
              {loading ? 'Sending OTP...' : 'Send Verification OTP'}
            </Button>
          </form>
        ) : (
          <form onSubmit={handleVerify} className="space-y-4">
            {devOtp && (
              <div className="rounded-xl bg-blue-50 border border-blue-200 p-3 text-xs text-[#2563EB]">
                Simulator OTP: <span className="font-mono font-bold">{devOtp}</span>
              </div>
            )}
            <div>
              <Label htmlFor="otp">Enter 6-Digit OTP</Label>
              <Input
                id="otp"
                placeholder="123456"
                maxLength={6}
                value={otp}
                onChange={(e) => setOtp(e.target.value)}
                required
              />
            </div>
            <Button type="submit" size="lg" className="w-full" disabled={loading}>
              <ShieldCheck className="h-4 w-4" />
              {loading ? 'Verifying...' : 'Verify & Open Dashboard'}
            </Button>
            <button
              type="button"
              onClick={() => setOtpSent(false)}
              className="w-full text-center text-xs text-slate-500 hover:text-[#0F766E]"
            >
              Change mobile number
            </button>
          </form>
        )}

        <div className="pt-4 border-t border-slate-100 text-center text-xs text-slate-500">
          Are you a clinic doctor or staff member?{' '}
          <Link href="/login/staff" className="font-semibold text-[#0F766E] hover:underline">
            Staff Login →
          </Link>
        </div>
      </Card>
    </div>
  );
}
