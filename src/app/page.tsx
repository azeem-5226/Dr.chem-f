'use client';

import React from 'react';
import Link from 'next/link';
import { useQuery } from '@tanstack/react-query';
import { motion } from 'framer-motion';
import {
  Activity,
  ArrowRight,
  BellRing,
  CalendarCheck,
  Clock,
  FileText,
  HeartPulse,
  MapPin,
  Phone,
  ShieldCheck,
  Stethoscope,
  Users,
} from 'lucide-react';
import { apiFetch } from '@/lib/api';
import { Badge, Button, Card, Skeleton } from '@/components/ui/primitives';

interface OverviewResponse {
  clinic: {
    name: string;
    tagline: string;
    address: string;
    city: string;
    state: string;
    pincode: string;
    phone: string;
    email: string;
    mapEmbedUrl?: string;
    timings: Array<{
      day: string;
      morning: string;
      afternoon: string;
      evening: string;
      isOpen: boolean;
    }>;
    services: Array<{ title: string; description: string; icon: string }>;
    faqs: Array<{ question: string; answer: string }>;
  } | null;
  todayDate: string;
  doctors: Array<{
    _id: string;
    name: string;
    specialization: string;
    qualification: string;
    experienceYears: number;
    bio: string;
    consultationFee: number;
    isAvailableToday: boolean;
    liveStatus: {
      currentTokenNumber: string | null;
      queueStatus: string;
      session: string | null;
      waitingCount: number;
      estimatedWaitMinutes: number;
    };
  }>;
}

export default function HomePage() {
  const { data, isLoading } = useQuery({
    queryKey: ['public-overview'],
    queryFn: () => apiFetch<OverviewResponse>('/public/overview'),
    refetchInterval: 20000,
  });

  const clinic = data?.clinic;
  const doctors = data?.doctors || [];

  return (
    <div className="space-y-20 pb-20">
      {/* Hero Section */}
      <section className="relative overflow-hidden bg-white border-b border-slate-200/80">
        <div className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8 lg:py-24">
          <div className="grid grid-cols-1 gap-12 lg:grid-cols-12 lg:items-center">
            <motion.div
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.4 }}
              className="lg:col-span-7 space-y-6"
            >
              <Badge variant="success" className="px-3 py-1 text-xs">
                <span className="h-2 w-2 rounded-full bg-emerald-500 animate-pulse" />
                Live OPD Queue & Instant Token Booking
              </Badge>

              <h1 className="text-4xl font-bold tracking-tight text-[#0F172A] sm:text-5xl leading-[1.12]">
                Skip the Waiting Room at{' '}
                <span className="text-[#0F766E]">Al-Shifa Clinic</span>
              </h1>

              <p className="text-lg text-slate-600 max-w-2xl leading-relaxed">
                Book your OPD token from home with mobile OTP, track the live doctor
                queue in real time, receive automatic 15-minute WhatsApp alerts, and
                download digital prescriptions securely.
              </p>

              <div className="flex flex-wrap items-center gap-3.5 pt-2">
                <Link href="/book">
                  <Button size="lg">
                    <CalendarCheck className="h-5 w-5" />
                    Book Token Now
                    <ArrowRight className="h-4 w-4" />
                  </Button>
                </Link>
                <Link href="/track">
                  <Button variant="outline" size="lg">
                    <Activity className="h-5 w-5 text-[#2563EB]" />
                    Track Your Token
                  </Button>
                </Link>
              </div>

              <div className="grid grid-cols-3 gap-4 pt-4 max-w-lg">
                <div className="rounded-xl bg-[#F8FAFC] p-3 border border-slate-200/70">
                  <p className="text-xs text-slate-500">Booking Time</p>
                  <p className="text-base font-bold text-[#0F172A]">&lt; 60 sec</p>
                </div>
                <div className="rounded-xl bg-[#F8FAFC] p-3 border border-slate-200/70">
                  <p className="text-xs text-slate-500">Live Updates</p>
                  <p className="text-base font-bold text-[#0F766E]">Real-Time</p>
                </div>
                <div className="rounded-xl bg-[#F8FAFC] p-3 border border-slate-200/70">
                  <p className="text-xs text-slate-500">Prescriptions</p>
                  <p className="text-base font-bold text-[#2563EB]">Digital PDF</p>
                </div>
              </div>
            </motion.div>

            {/* Live Doctor Queue Snapshot */}
            <div className="lg:col-span-5">
              <Card className="p-6 border-slate-200">
                <div className="flex items-center justify-between mb-4">
                  <div>
                    <h2 className="text-base font-bold text-[#0F172A]">
                      Today&apos;s Live Queue Status
                    </h2>
                    <p className="text-xs text-slate-500">
                      {data?.todayDate ? `Date: ${data.todayDate} (IST)` : 'Loading live status...'}
                    </p>
                  </div>
                  <Badge variant="info">Live</Badge>
                </div>

                <div className="space-y-3">
                  {isLoading ? (
                    <>
                      <Skeleton className="h-20 w-full" />
                      <Skeleton className="h-20 w-full" />
                    </>
                  ) : doctors.length === 0 ? (
                    <p className="text-sm text-slate-500 py-6 text-center">
                      No doctors scheduled right now.
                    </p>
                  ) : (
                    doctors.map((doc) => (
                      <div
                        key={doc._id}
                        className="rounded-xl border border-slate-200/80 bg-[#F8FAFC] p-4 transition hover:border-[#0F766E]/40"
                      >
                        <div className="flex items-start justify-between gap-2">
                          <div>
                            <p className="font-semibold text-[#0F172A] text-sm">
                              {doc.name}
                            </p>
                            <p className="text-xs text-slate-500">{doc.specialization}</p>
                          </div>
                          <Badge variant={doc.isAvailableToday ? 'success' : 'danger'}>
                            {doc.isAvailableToday ? 'Available' : 'Unavailable'}
                          </Badge>
                        </div>

                        <div className="mt-3 grid grid-cols-3 gap-2 text-center">
                          <div className="rounded-lg bg-white p-2 border border-slate-100">
                            <p className="text-[10px] uppercase tracking-wider text-slate-400">
                              Now Serving
                            </p>
                            <p className="text-sm font-bold text-[#0F766E]">
                              {doc.liveStatus.currentTokenNumber || '—'}
                            </p>
                          </div>
                          <div className="rounded-lg bg-white p-2 border border-slate-100">
                            <p className="text-[10px] uppercase tracking-wider text-slate-400">
                              Waiting
                            </p>
                            <p className="text-sm font-bold text-[#0F172A]">
                              {doc.liveStatus.waitingCount}
                            </p>
                          </div>
                          <div className="rounded-lg bg-white p-2 border border-slate-100">
                            <p className="text-[10px] uppercase tracking-wider text-slate-400">
                              Est. Wait
                            </p>
                            <p className="text-sm font-bold text-[#2563EB]">
                              {doc.liveStatus.estimatedWaitMinutes}m
                            </p>
                          </div>
                        </div>
                      </div>
                    ))
                  )}
                </div>

                <div className="mt-4 pt-3 border-t border-slate-100 flex justify-between items-center">
                  <span className="text-xs text-slate-500">
                    Walk-in & online tokens share one queue
                  </span>
                  <Link href="/book" className="text-xs font-semibold text-[#0F766E] hover:underline">
                    Book Slot →
                  </Link>
                </div>
              </Card>
            </div>
          </div>
        </div>
      </section>

      {/* How It Works */}
      <section className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="text-center max-w-2xl mx-auto mb-10">
          <h2 className="text-2xl font-bold text-[#0F172A] sm:text-3xl">
            How Smart Token Booking Works
          </h2>
          <p className="mt-2 text-slate-600">
            Designed to save your time and keep clinic visits calm and predictable.
          </p>
        </div>

        <div className="grid grid-cols-1 gap-6 md:grid-cols-4">
          {[
            {
              step: '01',
              title: 'Book with OTP',
              desc: 'Choose your doctor, date, and session. Verify your mobile number via OTP—no password needed.',
              icon: CalendarCheck,
            },
            {
              step: '02',
              title: 'Track Live Queue',
              desc: 'Open your private tracking link or scan your QR code to see real-time token progress.',
              icon: Activity,
            },
            {
              step: '03',
              title: '15-Min WhatsApp Alert',
              desc: 'Receive an automatic WhatsApp alert when your turn is ~15 minutes away.',
              icon: BellRing,
            },
            {
              step: '04',
              title: 'Digital Rx & Follow-Up',
              desc: 'Download your doctor-approved A4 prescription PDF and get timely follow-up reminders.',
              icon: FileText,
            },
          ].map((item) => (
            <Card key={item.step} className="p-6">
              <div className="flex items-center justify-between mb-4">
                <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#0F766E]/10 text-[#0F766E]">
                  <item.icon className="h-5 w-5" />
                </div>
                <span className="text-xs font-bold text-slate-400">STEP {item.step}</span>
              </div>
              <h3 className="text-base font-bold text-[#0F172A]">{item.title}</h3>
              <p className="mt-1.5 text-sm text-slate-600 leading-relaxed">{item.desc}</p>
            </Card>
          ))}
        </div>
      </section>

      {/* Clinic Services */}
      <section className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between mb-8 gap-4">
          <div>
            <h2 className="text-2xl font-bold text-[#0F172A] sm:text-3xl">
              Clinic Services
            </h2>
            <p className="mt-1 text-slate-600">
              Evidence-based outpatient care across primary and specialty medicine.
            </p>
          </div>
          <Link href="/services" className="text-sm font-semibold text-[#0F766E] hover:underline">
            View all services →
          </Link>
        </div>

        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {(clinic?.services || []).map((srv, idx) => (
            <Card key={idx} className="p-6 hover:border-[#0F766E]/40 transition">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-blue-50 text-[#2563EB] mb-4">
                <HeartPulse className="h-5 w-5" />
              </div>
              <h3 className="text-base font-bold text-[#0F172A]">{srv.title}</h3>
              <p className="mt-1.5 text-sm text-slate-600">{srv.description}</p>
            </Card>
          ))}
        </div>
      </section>

      {/* Our Doctors */}
      <section className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between mb-8 gap-4">
          <div>
            <h2 className="text-2xl font-bold text-[#0F172A] sm:text-3xl">
              Meet Our Doctors
            </h2>
            <p className="mt-1 text-slate-600">
              Experienced, compassionate specialists dedicated to your wellbeing.
            </p>
          </div>
          <Link href="/doctors" className="text-sm font-semibold text-[#0F766E] hover:underline">
            View all doctors →
          </Link>
        </div>

        <div className="grid grid-cols-1 gap-6 md:grid-cols-3">
          {doctors.map((doc) => (
            <Card key={doc._id} className="p-6 flex flex-col justify-between">
              <div>
                <div className="flex items-start justify-between gap-3">
                  <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[#0F766E] text-white font-bold text-lg">
                    {doc.name.split(' ').slice(-1)[0]?.[0] || 'D'}
                  </div>
                  <Badge variant={doc.isAvailableToday ? 'success' : 'warning'}>
                    {doc.isAvailableToday ? 'Available Today' : 'Away'}
                  </Badge>
                </div>
                <h3 className="mt-4 text-lg font-bold text-[#0F172A]">{doc.name}</h3>
                <p className="text-sm font-medium text-[#0F766E]">{doc.specialization}</p>
                <p className="text-xs text-slate-500 mt-0.5">
                  {doc.qualification} • {doc.experienceYears} yrs exp
                </p>
                <p className="mt-3 text-sm text-slate-600 line-clamp-3">{doc.bio}</p>
              </div>
              <div className="mt-5 pt-4 border-t border-slate-100 flex items-center justify-between">
                <span className="text-sm font-semibold text-[#0F172A]">
                  Fee: ₹{doc.consultationFee}
                </span>
                <Link href={`/book?doctorId=${doc._id}`}>
                  <Button size="sm">Book Token</Button>
                </Link>
              </div>
            </Card>
          ))}
        </div>
      </section>

      {/* Clinic Timings & Location */}
      <section className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 gap-8 lg:grid-cols-2">
          <Card className="p-6 sm:p-8">
            <div className="flex items-center gap-2.5 mb-5">
              <Clock className="h-5 w-5 text-[#0F766E]" />
              <h2 className="text-xl font-bold text-[#0F172A]">Clinic Timings (IST)</h2>
            </div>
            <div className="space-y-4">
              {(clinic?.timings || []).map((t, i) => (
                <div
                  key={i}
                  className="rounded-xl bg-[#F8FAFC] p-4 border border-slate-200/70"
                >
                  <p className="font-semibold text-[#0F172A] text-sm mb-2">{t.day}</p>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 text-xs text-slate-600">
                    <div><span className="font-medium text-slate-800">Morning:</span> {t.morning}</div>
                    <div><span className="font-medium text-slate-800">Afternoon:</span> {t.afternoon}</div>
                    <div><span className="font-medium text-slate-800">Evening:</span> {t.evening}</div>
                  </div>
                </div>
              ))}
            </div>
          </Card>

          <Card className="p-6 sm:p-8 space-y-4">
            <div className="flex items-center gap-2.5">
              <MapPin className="h-5 w-5 text-[#0F766E]" />
              <h2 className="text-xl font-bold text-[#0F172A]">Location & Directions</h2>
            </div>
            <p className="text-sm text-slate-600">
              {clinic
                ? `${clinic.address}, ${clinic.city}, ${clinic.state} - ${clinic.pincode}`
                : '14, Rose Avenue, Chembur East, Mumbai - 400071'}
            </p>
            <div className="flex items-center gap-4 text-sm text-slate-700">
              <span className="flex items-center gap-1.5">
                <Phone className="h-4 w-4 text-[#0F766E]" />
                {clinic?.phone || '+91 22 2520 4400'}
              </span>
              <span className="flex items-center gap-1.5">
                <ShieldCheck className="h-4 w-4 text-[#2563EB]" />
                Wheelchair Accessible
              </span>
            </div>
            <div className="overflow-hidden rounded-xl border border-slate-200 h-56 bg-slate-100">
              {clinic?.mapEmbedUrl ? (
                <iframe
                  title="Al-Shifa Clinic Map"
                  src={clinic.mapEmbedUrl}
                  className="h-full w-full border-0"
                  loading="lazy"
                />
              ) : (
                <div className="flex h-full items-center justify-center text-sm text-slate-500">
                  Chembur East, Mumbai
                </div>
              )}
            </div>
          </Card>
        </div>
      </section>

      {/* FAQs */}
      <section className="mx-auto max-w-4xl px-4 sm:px-6 lg:px-8">
        <div className="text-center mb-8">
          <h2 className="text-2xl font-bold text-[#0F172A] sm:text-3xl">
            Frequently Asked Questions
          </h2>
        </div>
        <div className="space-y-3">
          {(clinic?.faqs || []).map((faq, idx) => (
            <Card key={idx} className="p-5">
              <h3 className="font-semibold text-[#0F172A] text-sm sm:text-base">
                {faq.question}
              </h3>
              <p className="mt-1.5 text-sm text-slate-600">{faq.answer}</p>
            </Card>
          ))}
        </div>
      </section>
    </div>
  );
}
