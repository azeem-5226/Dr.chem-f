import React from 'react';
import { Card } from '@/components/ui/primitives';

export default function PrivacyPolicyPage() {
  return (
    <div className="mx-auto max-w-4xl px-4 py-12 sm:px-6 lg:px-8">
      <Card className="p-8 space-y-4 text-sm text-slate-700 leading-relaxed">
        <h1 className="text-2xl font-bold text-[#0F172A]">Privacy Policy</h1>
        <p>
          Al-Shifa Clinic respects patient confidentiality and protects personal and clinical
          information in accordance with applicable healthcare privacy standards.
        </p>
        <h2 className="text-base font-bold text-[#0F172A] pt-2">1. Information Collected</h2>
        <p>
          We collect patient name, mobile number, age, gender, appointment preferences, and
          authorized clinical records solely to provide medical consultations, queue updates,
          digital prescriptions, and follow-up reminders.
        </p>
        <h2 className="text-base font-bold text-[#0F172A] pt-2">2. WhatsApp & Consent</h2>
        <p>
          Automated WhatsApp notifications are sent only to patients who explicitly opt in.
          Medical diagnoses and prescription contents are never included in WhatsApp message
          bodies; only authenticated links are shared. Patients may opt out at any time from
          their Patient Dashboard.
        </p>
        <h2 className="text-base font-bold text-[#0F172A] pt-2">3. Access Control & Retention</h2>
        <p>
          Prescriptions are stored privately and require authenticated access. Receptionists
          do not have unrestricted access to private clinical notes.
        </p>
      </Card>
    </div>
  );
}
