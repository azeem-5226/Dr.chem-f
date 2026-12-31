'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Menu, X, Stethoscope, Activity, UserCheck, LogOut } from 'lucide-react';
import { Button } from '@/components/ui/primitives';
import { useAuth } from '@/components/providers';
import { cn } from '@/lib/utils';

const navLinks = [
  { href: '/', label: 'Home' },
  { href: '/about', label: 'About' },
  { href: '/doctors', label: 'Doctors' },
  { href: '/services', label: 'Services' },
  { href: '/track', label: 'Track Token' },
  { href: '/faqs', label: 'FAQs' },
  { href: '/contact', label: 'Contact' },
];

export function Navbar() {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const { user, logout } = useAuth();

  const dashboardHref =
    user?.role === 'doctor'
      ? '/dashboard/doctor'
      : user?.role === 'receptionist'
      ? '/dashboard/receptionist'
      : user?.role === 'super_admin'
      ? '/dashboard/admin'
      : '/dashboard/patient';

  return (
    <header className="sticky top-0 z-40 w-full border-b border-slate-200/80 bg-white/95 backdrop-blur no-print">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
        <Link href="/" className="flex items-center gap-2.5">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#0F766E] text-white shadow-sm">
            <Stethoscope className="h-5 w-5" />
          </div>
          <div>
            <span className="block text-base font-bold tracking-tight text-[#0F172A]">
              Al-Shifa Clinic
            </span>
            <span className="block text-[11px] font-medium text-slate-500">
              Smart Healthcare & Live Queue
            </span>
          </div>
        </Link>

        <nav className="hidden lg:flex items-center gap-1">
          {navLinks.map((link) => (
            <Link
              key={link.href}
              href={link.href}
              className={cn(
                'px-3 py-2 rounded-lg text-sm font-medium transition-colors',
                pathname === link.href
                  ? 'bg-[#0F766E]/10 text-[#0F766E]'
                  : 'text-slate-600 hover:text-[#0F172A] hover:bg-slate-100'
              )}
            >
              {link.label}
            </Link>
          ))}
        </nav>

        <div className="hidden lg:flex items-center gap-2.5">
          {user ? (
            <>
              <Link href={dashboardHref}>
                <Button variant="outline" size="sm">
                  <UserCheck className="h-4 w-4 text-[#0F766E]" />
                  Dashboard
                </Button>
              </Link>
              <Button variant="ghost" size="sm" onClick={() => void logout()}>
                <LogOut className="h-4 w-4" />
              </Button>
            </>
          ) : (
            <Link href="/login/patient">
              <Button variant="outline" size="sm">
                Patient Login
              </Button>
            </Link>
          )}
          <Link href="/book">
            <Button size="sm">
              <Activity className="h-4 w-4" />
              Book Token
            </Button>
          </Link>
        </div>

        <button
          type="button"
          className="lg:hidden rounded-lg p-2 text-slate-600 hover:bg-slate-100"
          onClick={() => setOpen(!open)}
          aria-label="Toggle Menu"
        >
          {open ? <X className="h-6 w-6" /> : <Menu className="h-6 w-6" />}
        </button>
      </div>

      {open && (
        <div className="lg:hidden border-t border-slate-200 bg-white px-4 py-4 space-y-2">
          {navLinks.map((link) => (
            <Link
              key={link.href}
              href={link.href}
              onClick={() => setOpen(false)}
              className={cn(
                'block px-3 py-2.5 rounded-xl text-sm font-medium',
                pathname === link.href
                  ? 'bg-[#0F766E]/10 text-[#0F766E]'
                  : 'text-slate-700 hover:bg-slate-50'
              )}
            >
              {link.label}
            </Link>
          ))}
          <div className="pt-3 border-t border-slate-100 flex flex-col gap-2">
            <Link href="/book" onClick={() => setOpen(false)}>
              <Button className="w-full">Book Token Now</Button>
            </Link>
            {user ? (
              <Link href={dashboardHref} onClick={() => setOpen(false)}>
                <Button variant="outline" className="w-full">
                  Open Dashboard
                </Button>
              </Link>
            ) : (
              <div className="grid grid-cols-2 gap-2">
                <Link href="/login/patient" onClick={() => setOpen(false)}>
                  <Button variant="outline" className="w-full">
                    Patient Login
                  </Button>
                </Link>
                <Link href="/login/staff" onClick={() => setOpen(false)}>
                  <Button variant="outline" className="w-full">
                    Staff Login
                  </Button>
                </Link>
              </div>
            )}
          </div>
        </div>
      )}
    </header>
  );
}
