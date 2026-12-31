'use client';

import React from 'react';
import Link from 'next/link';
import { useQuery } from '@tanstack/react-query';
import { apiFetch } from '@/lib/api';
import { Badge, Button, Card, Skeleton } from '@/components/ui/primitives';

interface DoctorItem {
  _id: string;
  name: string;
  specialization: string;
  qualification: string;
  experienceYears: number;
  bio: string;
  consultationFee: number;
  isAvailableToday: boolean;
  languages: string[];
}

export default function DoctorsPage() {
  const { data: doctors = [], isLoading } = useQuery({
    queryKey: ['public-doctors'],
    queryFn: () => apiFetch<DoctorItem[]>('/public/doctors'),
  });

  return (
    <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6 lg:px-8 space-y-8">
      <div>
        <h1 className="text-3xl font-bold text-[#0F172A]">Our Medical Specialists</h1>
        <p className="mt-1 text-slate-600">
          Choose your doctor and book an instant OPD token online.
        </p>
      </div>

      {isLoading ? (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <Skeleton className="h-64" />
          <Skeleton className="h-64" />
          <Skeleton className="h-64" />
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {doctors.map((doc) => (
            <Card key={doc._id} className="p-6 flex flex-col justify-between">
              <div className="space-y-3">
                <div className="flex items-start justify-between">
                  <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[#0F766E] text-white font-bold text-lg">
                    {doc.name.split(' ').slice(-1)[0]?.[0] || 'D'}
                  </div>
                  <Badge variant={doc.isAvailableToday ? 'success' : 'warning'}>
                    {doc.isAvailableToday ? 'Available Today' : 'Unavailable'}
                  </Badge>
                </div>
                <div>
                  <h2 className="text-lg font-bold text-[#0F172A]">{doc.name}</h2>
                  <p className="text-sm font-medium text-[#0F766E]">{doc.specialization}</p>
                  <p className="text-xs text-slate-500">
                    {doc.qualification} • {doc.experienceYears} yrs experience
                  </p>
                </div>
                <p className="text-sm text-slate-600">{doc.bio}</p>
                <div className="flex flex-wrap gap-1.5">
                  {doc.languages?.map((l) => (
                    <Badge key={l}>{l}</Badge>
                  ))}
                </div>
              </div>

              <div className="mt-6 pt-4 border-t border-slate-100 flex items-center justify-between">
                <span className="text-sm font-bold text-[#0F172A]">
                  Fee: ₹{doc.consultationFee}
                </span>
                <Link href={`/book?doctorId=${doc._id}`}>
                  <Button size="sm">Book Token</Button>
                </Link>
              </div>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
