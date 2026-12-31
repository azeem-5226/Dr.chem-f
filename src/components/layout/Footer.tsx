import React from 'react';
import Link from 'next/link';
import { Stethoscope, Phone, Mail, MapPin } from 'lucide-react';

export function Footer() {
  return (
    <footer className="border-t border-slate-200 bg-white text-slate-600 no-print">
      <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 gap-8 md:grid-cols-4">
          <div className="space-y-3">
            <div className="flex items-center gap-2.5">
              <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#0F766E] text-white">
                <Stethoscope className="h-5 w-5" />
              </div>
              <span className="text-lg font-bold text-[#0F172A]">Al-Shifa Clinic</span>
            </div>
            <p className="text-sm leading-relaxed text-slate-500">
              Smart outpatient care with online token booking, real-time queue tracking,
              digital prescriptions, and automated follow-up reminders.
            </p>
          </div>

          <div>
            <h3 className="text-sm font-semibold text-[#0F172A] mb-3">Quick Links</h3>
            <ul className="space-y-2 text-sm">
              <li><Link href="/book" className="hover:text-[#0F766E]">Book Token</Link></li>
              <li><Link href="/track" className="hover:text-[#0F766E]">Track Live Token</Link></li>
              <li><Link href="/doctors" className="hover:text-[#0F766E]">Our Doctors</Link></li>
              <li><Link href="/services" className="hover:text-[#0F766E]">Clinic Services</Link></li>
              <li><Link href="/faqs" className="hover:text-[#0F766E]">FAQs</Link></li>
            </ul>
          </div>

          <div>
            <h3 className="text-sm font-semibold text-[#0F172A] mb-3">Portals & Legal</h3>
            <ul className="space-y-2 text-sm">
              <li><Link href="/login/patient" className="hover:text-[#0F766E]">Patient Login</Link></li>
              <li><Link href="/login/staff" className="hover:text-[#0F766E]">Staff / Doctor Login</Link></li>
              <li><Link href="/privacy-policy" className="hover:text-[#0F766E]">Privacy Policy</Link></li>
              <li><Link href="/terms" className="hover:text-[#0F766E]">Terms & Conditions</Link></li>
            </ul>
          </div>

          <div>
            <h3 className="text-sm font-semibold text-[#0F172A] mb-3">Clinic Contact</h3>
            <ul className="space-y-2.5 text-sm">
              <li className="flex items-start gap-2">
                <MapPin className="h-4 w-4 text-[#0F766E] mt-0.5 shrink-0" />
                <span>14, Rose Avenue, Chembur East, Mumbai 400071</span>
              </li>
              <li className="flex items-center gap-2">
                <Phone className="h-4 w-4 text-[#0F766E] shrink-0" />
                <span>+91 22 2520 4400</span>
              </li>
              <li className="flex items-center gap-2">
                <Mail className="h-4 w-4 text-[#0F766E] shrink-0" />
                <span>care@alshifaclinic.example</span>
              </li>
            </ul>
          </div>
        </div>

        <div className="mt-10 border-t border-slate-100 pt-6 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-slate-500">
          <p>© {new Date().getFullYear()} Al-Shifa Clinic. All rights reserved.</p>
          <p>Clinic times displayed in IST (Asia/Kolkata).</p>
        </div>
      </div>
    </footer>
  );
}
