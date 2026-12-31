'use client';

import React from 'react';
import Link from 'next/link';
import { ShieldCheck, HeartHandshake, Clock, Award } from 'lucide-react';
import { Button, Card } from '@/components/ui/primitives';

export default function AboutPage() {
  return (
    <div className="mx-auto max-w-5xl px-4 py-12 sm:px-6 lg:px-8 space-y-12">
      <div className="space-y-4">
        <h1 className="text-3xl font-bold text-[#0F172A] sm:text-4xl">
          About Al-Shifa Clinic
        </h1>
        <p className="text-lg text-slate-600 leading-relaxed">
          Al-Shifa Clinic combines experienced medical specialists with modern digital
          queue orchestration so patients spend less time waiting and more time
          receiving attentive, unhurried clinical care.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-6 sm:grid-cols-2">
        {[
          {
            title: 'Zero-Wait Smart Queues',
            desc: 'Live Socket.IO token tracking and 15-minute WhatsApp alerts let you wait comfortably at home.',
            icon: Clock,
          },
          {
            title: 'Ethical & Patient-First Care',
            desc: 'Transparent consultation fees, clear clinical communication, and digital prescriptions.',
            icon: HeartHandshake,
          },
          {
            title: 'Strict Privacy & Security',
            desc: 'Role-based access controls ensure your clinical notes and prescriptions remain strictly confidential.',
            icon: ShieldCheck,
          },
          {
            title: 'Continuity of Follow-Up',
            desc: 'Automated follow-up reminders help patients complete recovery plans without missing checkups.',
            icon: Award,
          },
        ].map((item) => (
          <Card key={item.title} className="p-6 space-y-2">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#0F766E]/10 text-[#0F766E]">
              <item.icon className="h-5 w-5" />
            </div>
            <h2 className="text-lg font-bold text-[#0F172A]">{item.title}</h2>
            <p className="text-sm text-slate-600">{item.desc}</p>
          </Card>
        ))}
      </div>

      <div className="flex gap-3">
        <Link href="/book">
          <Button size="lg">Book Token Now</Button>
        </Link>
        <Link href="/doctors">
          <Button variant="outline" size="lg">Meet Our Doctors</Button>
        </Link>
      </div>
    </div>
  );
}
