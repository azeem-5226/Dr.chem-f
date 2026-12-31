'use client';

import React, { Suspense, useEffect, useState } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { useQuery } from '@tanstack/react-query';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { toast } from 'sonner';
import {
  CalendarCheck,
  CheckCircle2,
  Clock,
  QrCode,
  ShieldCheck,
  Smartphone,
} from 'lucide-react';
import { apiFetch, ApiError } from '@/lib/api';
import { Badge, Button, Card, Input, Label } from '@/components/ui/primitives';

const bookingSchema = z.object({
  fullName: z.string().min(2, 'Full name is required'),
  phone: z.string().min(10, 'Enter valid 10-digit mobile number').max(15),
  age: z.coerce.number().int().min(0).max(150),
  gender: z.enum(['male', 'female', 'other']),
  doctorId: z.string().min(1, 'Please select a doctor'),
  appointmentDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Select date'),
  session: z.enum(['morning', 'afternoon', 'evening']),
  isExistingPatient: z.boolean().default(false),
  reasonForVisit: z.string().max(300).optional(),
  whatsappConsent: z.boolean().default(true),
});

type BookingFormValues = z.infer<typeof bookingSchema>;

interface DoctorItem {
  _id: string;
  name: string;
  specialization: string;
  consultationFee: number;
  isAvailableToday: boolean;
}

interface AvailabilityResponse {
  date: string;
  isAvailable: boolean;
  reason?: string;
  sessions: Array<{
    session: 'morning' | 'afternoon' | 'evening';
    startTime: string;
    endTime: string;
    maxTokens: number;
    bookedCount: number;
    remainingTokens: number;
    isActive: boolean;
  }>;
}

interface BookingResult {
  bookingId: string;
  trackingCode: string;
  tokenNumber: string;
  appointmentDate: string;
  session: string;
  doctorName: string;
  currentTokenNumber: string | null;
  patientsAhead: number;
  estimatedWaitMinutes: number;
  trackingLink: string;
  qrCodeDataUrl: string;
}

function BookTokenInner() {
  const searchParams = useSearchParams();
  const initialDoctorId = searchParams.get('doctorId') || '';
  const todayStr = new Date().toISOString().slice(0, 10);

  const [otpSent, setOtpSent] = useState(false);
  const [otpCode, setOtpCode] = useState('');
  const [devOtpHint, setDevOtpHint] = useState<string | null>(null);
  const [verificationToken, setVerificationToken] = useState<string | null>(null);
  const [sendingOtp, setSendingOtp] = useState(false);
  const [verifyingOtp, setVerifyingOtp] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [bookingResult, setBookingResult] = useState<BookingResult | null>(null);

  const {
    register,
    handleSubmit,
    watch,
    setValue,
    formState: { errors },
  } = useForm<BookingFormValues>({
    resolver: zodResolver(bookingSchema),
    defaultValues: {
      doctorId: initialDoctorId,
      appointmentDate: todayStr,
      session: 'morning',
      gender: 'male',
      isExistingPatient: false,
      whatsappConsent: true,
    },
  });

  const selectedDoctorId = watch('doctorId');
  const selectedDate = watch('appointmentDate');
  const phoneValue = watch('phone');

  const { data: doctors = [] } = useQuery({
    queryKey: ['public-doctors'],
    queryFn: () => apiFetch<DoctorItem[]>('/public/doctors'),
  });

  useEffect(() => {
    if (!selectedDoctorId && doctors.length > 0) {
      setValue('doctorId', doctors[0]._id);
    }
  }, [doctors, selectedDoctorId, setValue]);

  const { data: availability } = useQuery({
    queryKey: ['doctor-availability', selectedDoctorId, selectedDate],
    queryFn: () =>
      apiFetch<AvailabilityResponse>(
        `/public/doctors/${selectedDoctorId}/availability?date=${selectedDate}`
      ),
    enabled: Boolean(selectedDoctorId && selectedDate),
  });

  const handleSendOtp = async () => {
    if (!phoneValue || phoneValue.length < 10) {
      toast.error('Please enter a valid mobile number first');
      return;
    }
    setSendingOtp(true);
    try {
      const res = await apiFetch<{ expiresInSeconds: number; devOtp?: string }>(
        '/auth/otp/send',
        {
          method: 'POST',
          body: JSON.stringify({ phone: phoneValue, purpose: 'booking' }),
        }
      );
      setOtpSent(true);
      setVerificationToken(null);
      if (res.devOtp) setDevOtpHint(res.devOtp);
      toast.success('OTP sent to your mobile number');
    } catch (err) {
      toast.error(err instanceof ApiError ? err.message : 'Failed to send OTP');
    } finally {
      setSendingOtp(false);
    }
  };

  const handleVerifyOtp = async () => {
    if (otpCode.trim().length !== 6) {
      toast.error('Enter the 6-digit OTP');
      return;
    }
    setVerifyingOtp(true);
    try {
      const res = await apiFetch<{
        verified: boolean;
        bookingVerificationToken: string;
      }>('/auth/otp/verify', {
        method: 'POST',
        body: JSON.stringify({
          phone: phoneValue,
          purpose: 'booking',
          code: otpCode.trim(),
        }),
      });
      setVerificationToken(res.bookingVerificationToken);
      toast.success('Mobile number verified!');
    } catch (err) {
      toast.error(err instanceof ApiError ? err.message : 'Invalid OTP');
    } finally {
      setVerifyingOtp(false);
    }
  };

  const onSubmit = async (values: BookingFormValues) => {
    if (!verificationToken) {
      toast.error('Please verify your mobile number via OTP before booking');
      return;
    }
    setSubmitting(true);
    try {
      const idempotencyKey = `${values.phone}_${values.doctorId}_${values.appointmentDate}_${values.session}_${Date.now()}`;
      const result = await apiFetch<BookingResult>('/appointments/book', {
        method: 'POST',
        body: JSON.stringify({
          ...values,
          otpVerificationToken: verificationToken,
          idempotencyKey,
        }),
      });
      setBookingResult(result);
      toast.success(`Token ${result.tokenNumber} booked successfully!`);
    } catch (err) {
      toast.error(err instanceof ApiError ? err.message : 'Booking failed');
    } finally {
      setSubmitting(false);
    }
  };

  if (bookingResult) {
    return (
      <div className="mx-auto max-w-2xl px-4 py-12">
        <Card className="p-6 sm:p-8 border-emerald-200">
          <div className="flex flex-col items-center text-center space-y-3">
            <div className="flex h-14 w-14 items-center justify-center rounded-full bg-emerald-50 text-emerald-600">
              <CheckCircle2 className="h-8 w-8" />
            </div>
            <Badge variant="success">Booking Confirmed</Badge>
            <h1 className="text-2xl font-bold text-[#0F172A]">
              Your Token: <span className="text-[#0F766E]">{bookingResult.tokenNumber}</span>
            </h1>
            <p className="text-sm text-slate-600">
              Booking ID: <span className="font-mono font-semibold">{bookingResult.bookingId}</span>
            </p>
          </div>

          <div className="mt-6 grid grid-cols-2 sm:grid-cols-3 gap-3">
            <div className="rounded-xl bg-[#F8FAFC] p-3.5 border border-slate-200/80">
              <p className="text-xs text-slate-500">Doctor</p>
              <p className="text-sm font-semibold text-[#0F172A]">{bookingResult.doctorName}</p>
            </div>
            <div className="rounded-xl bg-[#F8FAFC] p-3.5 border border-slate-200/80">
              <p className="text-xs text-slate-500">Date & Session</p>
              <p className="text-sm font-semibold text-[#0F172A] capitalize">
                {bookingResult.appointmentDate} ({bookingResult.session})
              </p>
            </div>
            <div className="rounded-xl bg-[#F8FAFC] p-3.5 border border-slate-200/80 col-span-2 sm:col-span-1">
              <p className="text-xs text-slate-500">Estimated Wait</p>
              <p className="text-sm font-bold text-[#2563EB]">
                {bookingResult.estimatedWaitMinutes} mins ({bookingResult.patientsAhead} ahead)
              </p>
            </div>
          </div>

          <div className="mt-6 flex flex-col sm:flex-row items-center gap-6 rounded-2xl bg-[#F8FAFC] p-5 border border-slate-200">
            <img
              src={bookingResult.qrCodeDataUrl}
              alt="Check-in QR Code"
              className="h-32 w-32 rounded-xl border border-slate-200 bg-white p-1"
            />
            <div className="space-y-2 text-center sm:text-left">
              <p className="text-sm font-semibold text-[#0F172A] flex items-center justify-center sm:justify-start gap-1.5">
                <QrCode className="h-4 w-4 text-[#0F766E]" />
                Reception Check-in QR Code
              </p>
              <p className="text-xs text-slate-600">
                Show this QR code at the reception desk upon arrival, or track your live
                queue turn from home.
              </p>
              <div className="flex flex-wrap gap-2 pt-1 justify-center sm:justify-start">
                <Link href={`/track/${bookingResult.trackingCode}`}>
                  <Button size="sm">Track Live Token</Button>
                </Link>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => {
                    setBookingResult(null);
                    setVerificationToken(null);
                    setOtpSent(false);
                    setOtpCode('');
                  }}
                >
                  Book Another
                </Button>
              </div>
            </div>
          </div>
        </Card>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-4xl px-4 py-10 sm:px-6 lg:px-8">
      <div className="mb-8">
        <Badge variant="info" className="mb-2">No Password Required</Badge>
        <h1 className="text-3xl font-bold text-[#0F172A]">Book Your OPD Token</h1>
        <p className="mt-1 text-slate-600">
          Reserve your slot online and receive real-time WhatsApp queue updates.
        </p>
      </div>

      <form onSubmit={handleSubmit(onSubmit)} className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <Card className="p-6 lg:col-span-7 space-y-5">
          <h2 className="text-lg font-bold text-[#0F172A]">Patient & Visit Details</h2>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="sm:col-span-2">
              <Label htmlFor="fullName">Patient Full Name</Label>
              <Input id="fullName" placeholder="e.g. Rahul Sharma" {...register('fullName')} />
              {errors.fullName && (
                <p className="mt-1 text-xs text-red-600">{errors.fullName.message}</p>
              )}
            </div>

            <div>
              <Label htmlFor="age">Age (Years)</Label>
              <Input id="age" type="number" placeholder="32" {...register('age')} />
              {errors.age && (
                <p className="mt-1 text-xs text-red-600">{errors.age.message}</p>
              )}
            </div>

            <div>
              <Label htmlFor="gender">Gender</Label>
              <select
                id="gender"
                className="w-full h-10 rounded-xl border border-slate-300 bg-white px-3 text-sm"
                {...register('gender')}
              >
                <option value="male">Male</option>
                <option value="female">Female</option>
                <option value="other">Other</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <Label htmlFor="doctorId">Select Doctor</Label>
              <select
                id="doctorId"
                className="w-full h-10 rounded-xl border border-slate-300 bg-white px-3 text-sm"
                {...register('doctorId')}
              >
                {doctors.map((d) => (
                  <option key={d._id} value={d._id}>
                    {d.name} ({d.specialization})
                  </option>
                ))}
              </select>
            </div>

            <div>
              <Label htmlFor="appointmentDate">Appointment Date</Label>
              <Input
                id="appointmentDate"
                type="date"
                min={todayStr}
                {...register('appointmentDate')}
              />
            </div>
          </div>

          <div>
            <Label>Select Available Session</Label>
            {availability && !availability.isAvailable ? (
              <div className="rounded-xl bg-amber-50 border border-amber-200 p-3 text-sm text-amber-800">
                {availability.reason || 'No sessions available on this date.'}
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                {(availability?.sessions || [
                  { session: 'morning', startTime: '09:00', endTime: '13:00', remainingTokens: 25, isActive: true },
                  { session: 'afternoon', startTime: '14:00', endTime: '16:30', remainingTokens: 15, isActive: true },
                  { session: 'evening', startTime: '17:30', endTime: '21:00', remainingTokens: 25, isActive: true },
                ]).map((s) => {
                  const selected = watch('session') === s.session;
                  return (
                    <button
                      key={s.session}
                      type="button"
                      disabled={!s.isActive}
                      onClick={() => setValue('session', s.session)}
                      className={`rounded-xl border p-3 text-left transition ${
                        selected
                          ? 'border-[#0F766E] bg-[#0F766E]/5 ring-2 ring-[#0F766E]/20'
                          : 'border-slate-200 bg-white hover:border-slate-300'
                      } ${!s.isActive ? 'opacity-45 cursor-not-allowed' : ''}`}
                    >
                      <p className="text-sm font-semibold capitalize text-[#0F172A]">
                        {s.session}
                      </p>
                      <p className="text-xs text-slate-500 flex items-center gap-1 mt-0.5">
                        <Clock className="h-3 w-3" /> {s.startTime} - {s.endTime}
                      </p>
                      <p className="text-[11px] font-medium text-[#0F766E] mt-1">
                        {s.isActive ? `${s.remainingTokens} slots left` : 'Full / Closed'}
                      </p>
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          <div className="flex items-center gap-6">
            <label className="flex items-center gap-2 text-sm text-slate-700 cursor-pointer">
              <input
                type="checkbox"
                className="rounded border-slate-300 text-[#0F766E]"
                {...register('isExistingPatient')}
              />
              Existing Al-Shifa patient
            </label>
          </div>

          <div>
            <Label htmlFor="reasonForVisit">Reason for Visit (Optional)</Label>
            <Input
              id="reasonForVisit"
              placeholder="e.g. Fever, routine checkup, follow-up"
              {...register('reasonForVisit')}
            />
          </div>

          <label className="flex items-start gap-2.5 rounded-xl bg-[#F8FAFC] p-3.5 border border-slate-200/80 cursor-pointer">
            <input
              type="checkbox"
              className="mt-0.5 rounded border-slate-300 text-[#0F766E]"
              {...register('whatsappConsent')}
            />
            <span className="text-xs text-slate-600 leading-relaxed">
              I consent to receive WhatsApp appointment confirmation, 15-minute turn
              alerts, prescription links, and follow-up reminders from Al-Shifa Clinic.
            </span>
          </label>
        </Card>

        {/* OTP Verification Panel */}
        <Card className="p-6 lg:col-span-5 h-fit space-y-5">
          <div className="flex items-center gap-2">
            <Smartphone className="h-5 w-5 text-[#0F766E]" />
            <h2 className="text-lg font-bold text-[#0F172A]">Mobile OTP Verification</h2>
          </div>

          <div>
            <Label htmlFor="phone">Mobile Number</Label>
            <div className="flex gap-2">
              <Input
                id="phone"
                type="tel"
                placeholder="9876543210"
                disabled={Boolean(verificationToken)}
                {...register('phone')}
              />
              <Button
                type="button"
                variant="secondary"
                onClick={handleSendOtp}
                disabled={sendingOtp || Boolean(verificationToken)}
              >
                {sendingOtp ? 'Sending...' : otpSent ? 'Resend' : 'Send OTP'}
              </Button>
            </div>
            {errors.phone && (
              <p className="mt-1 text-xs text-red-600">{errors.phone.message}</p>
            )}
          </div>

          {otpSent && !verificationToken && (
            <div className="space-y-3 rounded-xl bg-[#F8FAFC] p-4 border border-slate-200">
              {devOtpHint && (
                <p className="text-xs font-medium text-[#2563EB]">
                  Development OTP Simulator Code: <span className="font-mono font-bold">{devOtpHint}</span>
                </p>
              )}
              <Label htmlFor="otp">Enter 6-Digit OTP</Label>
              <div className="flex gap-2">
                <Input
                  id="otp"
                  value={otpCode}
                  onChange={(e) => setOtpCode(e.target.value)}
                  placeholder="123456"
                  maxLength={6}
                />
                <Button type="button" onClick={handleVerifyOtp} disabled={verifyingOtp}>
                  {verifyingOtp ? 'Checking...' : 'Verify'}
                </Button>
              </div>
            </div>
          )}

          {verificationToken && (
            <div className="flex items-center gap-2 rounded-xl bg-emerald-50 border border-emerald-200 p-3 text-sm font-medium text-emerald-800">
              <ShieldCheck className="h-5 w-5 text-emerald-600 shrink-0" />
              Mobile number verified! Ready to confirm your token.
            </div>
          )}

          <Button
            type="submit"
            size="lg"
            className="w-full"
            disabled={!verificationToken || submitting}
          >
            <CalendarCheck className="h-5 w-5" />
            {submitting ? 'Generating Token...' : 'Confirm & Generate Token'}
          </Button>
        </Card>
      </form>
    </div>
  );
}

export default function BookTokenPage() {
  return (
    <Suspense fallback={<div className="p-10 text-center text-slate-500">Loading booking form...</div>}>
      <BookTokenInner />
    </Suspense>
  );
}
