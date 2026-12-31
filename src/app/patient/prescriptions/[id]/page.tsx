'use client';

import React from 'react';
import { useParams } from 'next/navigation';
import { useQuery } from '@tanstack/react-query';
import { Download, Printer } from 'lucide-react';
import { API_BASE_URL, apiFetch } from '@/lib/api';
import { Badge, Button, Card, Skeleton } from '@/components/ui/primitives';

interface PrescriptionDetail {
  _id: string;
  prescriptionNumber: string;
  symptoms: string;
  clinicalFindings: string;
  diagnosis: string;
  medicines: Array<{
    name: string;
    dosage: string;
    frequency: string;
    duration: string;
    instructions?: string;
  }>;
  recommendedTests: string[];
  doctorNotes?: string;
  followUpDate?: string;
  isApproved: boolean;
  approvedAt?: string;
  version: number;
  doctorId: {
    name: string;
    qualification: string;
    specialization: string;
    registrationNumber: string;
  };
  patientId: {
    fullName: string;
    age: number;
    gender: string;
    patientCode: string;
  };
}

export default function PrescriptionDetailPage() {
  const params = useParams<{ id: string }>();
  const { data, isLoading, error } = useQuery({
    queryKey: ['prescription', params.id],
    queryFn: () => apiFetch<PrescriptionDetail>(`/prescriptions/${params.id}`),
  });

  if (isLoading) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-10">
        <Skeleton className="h-96 w-full" />
      </div>
    );
  }

  if (error || !data) {
    return (
      <div className="mx-auto max-w-md px-4 py-16 text-center">
        <Card className="p-8 text-sm text-red-600">
          Unauthorized or prescription not found. Please log in to view your prescription.
        </Card>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-3xl px-4 py-8 space-y-4">
      <div className="flex justify-end gap-2 no-print">
        <Button variant="outline" size="sm" onClick={() => window.print()}>
          <Printer className="h-4 w-4" /> Print
        </Button>
        <a
          href={`${API_BASE_URL}/prescriptions/${data._id}/pdf`}
          target="_blank"
          rel="noreferrer"
        >
          <Button size="sm">
            <Download className="h-4 w-4" /> Download A4 PDF
          </Button>
        </a>
      </div>

      <Card className="p-8 space-y-6">
        <div className="flex flex-wrap items-start justify-between gap-4 border-b border-slate-200 pb-5">
          <div>
            <h1 className="text-2xl font-bold text-[#0F766E]">Al-Shifa Clinic</h1>
            <p className="text-xs text-slate-500">
              14, Rose Avenue, Chembur East, Mumbai 400071
            </p>
          </div>
          <div className="text-right">
            <Badge variant={data.isApproved ? 'success' : 'warning'}>
              {data.isApproved ? 'Doctor Approved' : 'Draft'}
            </Badge>
            <p className="mt-1 text-xs font-mono text-slate-600">
              {data.prescriptionNumber} (v{data.version})
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm">
          <div>
            <p className="font-bold text-[#0F172A]">{data.doctorId.name}</p>
            <p className="text-slate-600">
              {data.doctorId.qualification} • {data.doctorId.specialization}
            </p>
            <p className="text-xs text-slate-500">
              Reg. No: {data.doctorId.registrationNumber}
            </p>
          </div>
          <div className="sm:text-right">
            <p className="font-bold text-[#0F172A]">{data.patientId.fullName}</p>
            <p className="text-slate-600 capitalize">
              {data.patientId.age} yrs / {data.patientId.gender}
            </p>
            <p className="text-xs text-slate-500">ID: {data.patientId.patientCode}</p>
          </div>
        </div>

        <div className="rounded-xl bg-[#F8FAFC] p-4 space-y-2 text-sm border border-slate-200/80">
          <p><span className="font-semibold">Symptoms:</span> {data.symptoms}</p>
          {data.clinicalFindings && (
            <p><span className="font-semibold">Clinical Findings:</span> {data.clinicalFindings}</p>
          )}
          <p><span className="font-semibold">Diagnosis:</span> {data.diagnosis}</p>
        </div>

        <div>
          <h2 className="text-sm font-bold text-[#0F766E] uppercase tracking-wider mb-3">
            Rx Medicines
          </h2>
          <div className="overflow-x-auto border border-slate-200 rounded-xl">
            <table className="w-full text-left text-sm">
              <thead className="bg-slate-50 text-xs uppercase text-slate-500 border-b border-slate-200">
                <tr>
                  <th className="px-3 py-2.5">Medicine</th>
                  <th className="px-3 py-2.5">Dosage</th>
                  <th className="px-3 py-2.5">Frequency</th>
                  <th className="px-3 py-2.5">Duration</th>
                  <th className="px-3 py-2.5">Instructions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {data.medicines.map((m, i) => (
                  <tr key={i}>
                    <td className="px-3 py-2.5 font-semibold">{m.name}</td>
                    <td className="px-3 py-2.5">{m.dosage}</td>
                    <td className="px-3 py-2.5">{m.frequency}</td>
                    <td className="px-3 py-2.5">{m.duration}</td>
                    <td className="px-3 py-2.5 text-slate-600">{m.instructions || '—'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {data.recommendedTests?.length > 0 && (
          <p className="text-sm">
            <span className="font-semibold">Recommended Tests:</span>{' '}
            {data.recommendedTests.join(', ')}
          </p>
        )}

        {data.doctorNotes && (
          <p className="text-sm">
            <span className="font-semibold">Doctor Notes:</span> {data.doctorNotes}
          </p>
        )}

        {data.followUpDate && (
          <p className="text-sm font-semibold text-[#2563EB]">
            Scheduled Follow-up: {data.followUpDate}
          </p>
        )}
      </Card>
    </div>
  );
}
