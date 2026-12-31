'use client';

import React from 'react';
import { useQuery } from '@tanstack/react-query';
import { apiFetch } from '@/lib/api';
import { Card, Skeleton } from '@/components/ui/primitives';

export default function FaqsPage() {
  const { data, isLoading } = useQuery({
    queryKey: ['public-overview'],
    queryFn: () =>
      apiFetch<{ clinic: { faqs: Array<{ question: string; answer: string }> } | null }>(
        '/public/overview'
      ),
  });

  const faqs = data?.clinic?.faqs || [];

  return (
    <div className="mx-auto max-w-3xl px-4 py-12 sm:px-6 lg:px-8 space-y-6">
      <div>
        <h1 className="text-3xl font-bold text-[#0F172A]">Frequently Asked Questions</h1>
        <p className="mt-1 text-slate-600">
          Everything you need to know about online tokens, live tracking, and prescriptions.
        </p>
      </div>

      {isLoading ? (
        <div className="space-y-3">
          <Skeleton className="h-24" />
          <Skeleton className="h-24" />
        </div>
      ) : (
        <div className="space-y-3">
          {faqs.map((faq, idx) => (
            <Card key={idx} className="p-5">
              <h2 className="font-semibold text-[#0F172A]">{faq.question}</h2>
              <p className="mt-1.5 text-sm text-slate-600">{faq.answer}</p>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
