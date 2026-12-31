'use client';

import React from 'react';
import { useQuery } from '@tanstack/react-query';
import { Mail, MapPin, Phone, Clock } from 'lucide-react';
import { apiFetch } from '@/lib/api';
import { Card } from '@/components/ui/primitives';

export default function ContactPage() {
  const { data } = useQuery({
    queryKey: ['public-overview'],
    queryFn: () =>
      apiFetch<{
        clinic: {
          name: string;
          address: string;
          city: string;
          state: string;
          pincode: string;
          phone: string;
          whatsappNumber: string;
          email: string;
          mapEmbedUrl?: string;
        } | null;
      }>('/public/overview'),
  });

  const clinic = data?.clinic;

  return (
    <div className="mx-auto max-w-5xl px-4 py-12 sm:px-6 lg:px-8 space-y-8">
      <div>
        <h1 className="text-3xl font-bold text-[#0F172A]">Contact & Location</h1>
        <p className="mt-1 text-slate-600">
          Reach out to Al-Shifa Clinic front desk or visit us during OPD hours.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <Card className="p-6 space-y-4">
          <h2 className="text-lg font-bold text-[#0F172A]">Clinic Desk</h2>
          <div className="space-y-3 text-sm text-slate-700">
            <p className="flex items-start gap-2.5">
              <MapPin className="h-4 w-4 text-[#0F766E] mt-0.5 shrink-0" />
              <span>
                {clinic
                  ? `${clinic.address}, ${clinic.city}, ${clinic.state} - ${clinic.pincode}`
                  : '14, Rose Avenue, Chembur East, Mumbai - 400071'}
              </span>
            </p>
            <p className="flex items-center gap-2.5">
              <Phone className="h-4 w-4 text-[#0F766E] shrink-0" />
              <span>Phone: {clinic?.phone || '+91 22 2520 4400'}</span>
            </p>
            <p className="flex items-center gap-2.5">
              <Mail className="h-4 w-4 text-[#0F766E] shrink-0" />
              <span>Email: {clinic?.email || 'care@alshifaclinic.example'}</span>
            </p>
            <p className="flex items-center gap-2.5">
              <Clock className="h-4 w-4 text-[#0F766E] shrink-0" />
              <span>Mon–Sat: 9:00 AM – 9:00 PM | Sun: 10:00 AM – 1:00 PM (IST)</span>
            </p>
          </div>
        </Card>

        <Card className="overflow-hidden h-72">
          {clinic?.mapEmbedUrl ? (
            <iframe
              title="Clinic Map"
              src={clinic.mapEmbedUrl}
              className="h-full w-full border-0"
              loading="lazy"
            />
          ) : (
            <div className="flex h-full items-center justify-center text-sm text-slate-500">
              Chembur East, Mumbai
            </div>
          )}
        </Card>
      </div>
    </div>
  );
}
