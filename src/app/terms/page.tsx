import React from 'react';
import { Card } from '@/components/ui/primitives';

export default function TermsPage() {
  return (
    <div className="mx-auto max-w-4xl px-4 py-12 sm:px-6 lg:px-8">
      <Card className="p-8 space-y-4 text-sm text-slate-700 leading-relaxed">
        <h1 className="text-2xl font-bold text-[#0F172A]">Terms & Conditions</h1>
        <p>
          By booking an OPD token or using Al-Shifa Clinic&apos;s digital portal, you agree to the
          following terms:
        </p>
        <ul className="list-disc pl-5 space-y-2">
          <li>Token waiting times are estimates based on average consultation duration and may vary for urgent clinical cases.</li>
          <li>Patients arriving after their token is called may be marked as skipped and restored at the doctor&apos;s or receptionist&apos;s discretion.</li>
          <li>Digital prescriptions are valid only when approved by a registered physician.</li>
          <li>For medical emergencies, please visit the nearest emergency hospital department immediately rather than booking a standard OPD token.</li>
        </ul>
      </Card>
    </div>
  );
}
