'use client';

import React, { useEffect, useState } from 'react';
import { useParams } from 'next/navigation';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import {
  Activity,
  Clock,
  MapPin,
  RefreshCw,
  Stethoscope,
  Wifi,
  WifiOff,
} from 'lucide-react';
import { apiFetch } from '@/lib/api';
import { getSocket } from '@/lib/socket';
import { Badge, Button, Card, Skeleton } from '@/components/ui/primitives';

interface LiveTrackingData {
  bookingId: string;
  trackingCode: string;
  tokenNumber: string;
  appointmentDate: string;
  session: string;
  appointmentStatus: string;
  currentTokenNumber: string | null;
  queueStatus: string;
  patientsAhead: number;
  estimatedWaitMinutes: number;
  doctorName: string;
  doctorSpecialization: string;
  doctorAvailable: boolean;
  clinicLocation: string;
  lastUpdatedAt: string;
}

export default function LiveTokenTrackingPage() {
  const params = useParams<{ code: string }>();
  const code = params.code;
  const queryClient = useQueryClient();
  const [connected, setConnected] = useState(false);

  const { data, isLoading, error, refetch } = useQuery({
    queryKey: ['track-token', code],
    queryFn: () => apiFetch<LiveTrackingData>(`/appointments/track/${code}`),
    refetchInterval: connected ? 30000 : 8000, // Polling fallback when disconnected
    enabled: Boolean(code),
  });

  useEffect(() => {
    if (!code) return;
    const socket = getSocket();

    const onConnect = () => {
      setConnected(true);
      socket.emit('join:tracking', code);
    };
    const onDisconnect = () => setConnected(false);
    const onTokenUpdate = (payload: Partial<LiveTrackingData>) => {
      queryClient.setQueryData<LiveTrackingData>(['track-token', code], (prev) =>
        prev ? { ...prev, ...payload } : prev
      );
    };

    if (socket.connected) onConnect();
    socket.on('connect', onConnect);
    socket.on('disconnect', onDisconnect);
    socket.on('token:update', onTokenUpdate);

    return () => {
      socket.emit('leave:tracking', code);
      socket.off('connect', onConnect);
      socket.off('disconnect', onDisconnect);
      socket.off('token:update', onTokenUpdate);
    };
  }, [code, queryClient]);

  if (isLoading) {
    return (
      <div className="mx-auto max-w-md px-4 py-10 space-y-4">
        <Skeleton className="h-48 w-full" />
        <Skeleton className="h-32 w-full" />
      </div>
    );
  }

  if (error || !data) {
    return (
      <div className="mx-auto max-w-md px-4 py-16 text-center">
        <Card className="p-8 space-y-3">
          <h1 className="text-xl font-bold text-[#0F172A]">Token Not Found</h1>
          <p className="text-sm text-slate-600">
            Please verify your booking ID or tracking link and try again.
          </p>
        </Card>
      </div>
    );
  }

  const isYourTurn = data.appointmentStatus === 'in_consultation';
  const progressPct =
    data.appointmentStatus === 'completed'
      ? 100
      : isYourTurn
      ? 95
      : Math.max(10, Math.min(90, 90 - data.patientsAhead * 10));

  return (
    <div className="mx-auto max-w-lg px-4 py-8 sm:py-12 space-y-5">
      {/* Connection Indicator */}
      <div className="flex items-center justify-between">
        <Badge variant={connected ? 'success' : 'warning'}>
          {connected ? (
            <>
              <Wifi className="h-3.5 w-3.5" /> Live Connected
            </>
          ) : (
            <>
              <WifiOff className="h-3.5 w-3.5" /> Polling Fallback
            </>
          )}
        </Badge>
        <Button variant="ghost" size="sm" onClick={() => void refetch()}>
          <RefreshCw className="h-3.5 w-3.5" />
          Refresh
        </Button>
      </div>

      {/* Main Token Card */}
      <Card className="p-6 sm:p-8 text-center space-y-6">
        <div className="grid grid-cols-2 gap-4">
          <div className="rounded-2xl bg-[#0F766E]/5 border border-[#0F766E]/20 p-4">
            <p className="text-[11px] font-bold uppercase tracking-wider text-[#0F766E]">
              Your Token
            </p>
            <p className="mt-1 text-3xl sm:text-4xl font-extrabold text-[#0F172A]">
              {data.tokenNumber}
            </p>
          </div>

          <div className="rounded-2xl bg-blue-50/70 border border-blue-200/80 p-4">
            <p className="text-[11px] font-bold uppercase tracking-wider text-[#2563EB]">
              Now Serving
            </p>
            <p className="mt-1 text-3xl sm:text-4xl font-extrabold text-[#0F172A]">
              {data.currentTokenNumber || '—'}
            </p>
          </div>
        </div>

        {isYourTurn ? (
          <div className="rounded-2xl bg-emerald-600 text-white p-4 font-semibold animate-pulse">
            Your token is currently called! Please proceed to {data.doctorName}&apos;s room.
          </div>
        ) : data.queueStatus === 'paused' ? (
          <div className="rounded-2xl bg-amber-50 border border-amber-200 text-amber-800 p-3.5 text-sm font-medium">
            The queue is temporarily paused. Please stay tuned for updates.
          </div>
        ) : null}

        <div className="grid grid-cols-2 gap-4 pt-1">
          <div>
            <p className="text-xs text-slate-500">Patients Ahead</p>
            <p className="text-2xl font-bold text-[#0F172A]">{data.patientsAhead}</p>
          </div>
          <div>
            <p className="text-xs text-slate-500">Estimated Wait</p>
            <p className="text-2xl font-bold text-[#2563EB]">
              {data.estimatedWaitMinutes} Minutes
            </p>
          </div>
        </div>

        {/* Progress Bar */}
        <div className="space-y-1.5 text-left">
          <div className="flex justify-between text-xs text-slate-500">
            <span>Queue Progress</span>
            <span className="capitalize font-medium text-slate-700">
              {data.appointmentStatus.replace('_', ' ')}
            </span>
          </div>
          <div className="h-2.5 w-full overflow-hidden rounded-full bg-slate-100">
            <div
              className="h-full rounded-full bg-[#0F766E] transition-all duration-500"
              style={{ width: `${progressPct}%` }}
            />
          </div>
        </div>
      </Card>

      {/* Details Card */}
      <Card className="p-5 space-y-3 text-sm">
        <div className="flex items-center justify-between">
          <span className="flex items-center gap-2 text-slate-600">
            <Stethoscope className="h-4 w-4 text-[#0F766E]" /> Doctor
          </span>
          <span className="font-semibold text-[#0F172A]">
            {data.doctorName}{' '}
            <Badge variant={data.doctorAvailable ? 'success' : 'danger'} className="ml-1">
              {data.doctorAvailable ? 'Available' : 'Away'}
            </Badge>
          </span>
        </div>

        <div className="flex items-center justify-between">
          <span className="flex items-center gap-2 text-slate-600">
            <Activity className="h-4 w-4 text-[#0F766E]" /> Queue Status
          </span>
          <span className="font-semibold capitalize text-[#0F172A]">
            {data.queueStatus.replace('_', ' ')}
          </span>
        </div>

        <div className="flex items-center justify-between">
          <span className="flex items-center gap-2 text-slate-600">
            <Clock className="h-4 w-4 text-[#0F766E]" /> Date & Session
          </span>
          <span className="font-semibold capitalize text-[#0F172A]">
            {data.appointmentDate} ({data.session})
          </span>
        </div>

        <div className="flex items-start justify-between gap-4">
          <span className="flex items-center gap-2 text-slate-600 shrink-0">
            <MapPin className="h-4 w-4 text-[#0F766E]" /> Location
          </span>
          <span className="text-right text-slate-700">{data.clinicLocation}</span>
        </div>

        <p className="pt-2 border-t border-slate-100 text-[11px] text-slate-400 text-right">
          Last updated: {new Date(data.lastUpdatedAt).toLocaleTimeString()}
        </p>
      </Card>
    </div>
  );
}
