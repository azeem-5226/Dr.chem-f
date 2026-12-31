'use client';

import React, { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Search, Activity } from 'lucide-react';
import { Button, Card, Input, Label } from '@/components/ui/primitives';

export default function TrackLookupPage() {
  const router = useRouter();
  const [code, setCode] = useState('');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!code.trim()) return;
    router.push(`/track/${encodeURIComponent(code.trim())}`);
  };

  return (
    <div className="mx-auto max-w-lg px-4 py-16">
      <Card className="p-6 sm:p-8 space-y-5">
        <div className="flex items-center gap-3">
          <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#0F766E]/10 text-[#0F766E]">
            <Activity className="h-6 w-6" />
          </div>
          <div>
            <h1 className="text-xl font-bold text-[#0F172A]">Track Live Token</h1>
            <p className="text-xs text-slate-500">
              Enter your Booking ID or Tracking Code from your WhatsApp confirmation
            </p>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <Label htmlFor="trackingCode">Booking ID or Tracking Code</Label>
            <Input
              id="trackingCode"
              value={code}
              onChange={(e) => setCode(e.target.value)}
              placeholder="e.g. ASH-20270105-A1B2C3"
              required
            />
          </div>
          <Button type="submit" size="lg" className="w-full">
            <Search className="h-4 w-4" />
            View Live Queue Status
          </Button>
        </form>
      </Card>
    </div>
  );
}
