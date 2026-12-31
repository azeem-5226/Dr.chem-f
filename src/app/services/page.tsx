'use client';

import React from 'react';
import Link from 'next/link';
import { useQuery } from '@tanstack/react-query';
import { HeartPulse } from 'lucide-react';
import { apiFetch } from '@/lib/api';
import { Button, Card, Skeleton } from '@/components/ui/primitives';

export default function ServicesPage() {
  const { data, isLoading } = useQuery({
    queryKey: ['public-overview'],
    queryFn: () =>
      apiFetch<{ clinic: { services: Array<{ title: string; description: string }> } | null }>(
        '/public/overview'
      ),
  });

  const services = data?.clinic?.services || [];

  return (
    <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6 lg:px-8 space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold text-[#0F172A]">Clinic Services</h1>
          <p className="mt-1 text-slate-600">
            Comprehensive outpatient consultations and preventive care.
          </p>
        </div>
        <Link href="/book">
          <Button>Book Consultation Token</Button>
        </Link>
      </div>

      {isLoading ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
          <Skeleton className="h-40" />
          <Skeleton className="h-40" />
          <Skeleton className="h-40" />
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {services.map((s, idx) => (
            <Card key={idx} className="p-6 space-y-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-blue-50 text-[#2563EB]">
                <HeartPulse className="h-5 w-5" />
              </div>
              <h2 className="text-lg font-bold text-[#0F172A]">{s.title}</h2>
              <p className="text-sm text-slate-600">{s.description}</p>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
