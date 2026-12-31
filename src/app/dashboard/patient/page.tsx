'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import {
  Activity,
  Bell,
  Calendar,
  Download,
  FileText,
  RefreshCw,
  User,
  XCircle,
} from 'lucide-react';
import { API_BASE_URL, apiFetch, ApiError } from '@/lib/api';
import { useAuth } from '@/components/providers';
import { Badge, Button, Card, Input, Label, Skeleton } from '@/components/ui/primitives';

interface PatientDashboardData {
  patient: {
    _id: string;
    patientCode: string;
    fullName: string;
    phone: string;
    age: number;
    gender: string;
    whatsappOptIn: boolean;
    smsOptIn: boolean;
    emailOptIn: boolean;
  };
  upcomingAppointments: Array<{
    _id: string;
    bookingId: string;
    trackingCode: string;
    tokenNumber: string;
    appointmentDate: string;
    session: string;
    status: string;
    doctorId: { _id: string; name: string; specialization: string };
  }>;
  previousAppointments: Array<{
    _id: string;
    tokenNumber: string;
    appointmentDate: string;
    session: string;
    status: string;
    doctorId: { name: string; specialization: string };
  }>;
  prescriptions: Array<{
    _id: string;
    prescriptionNumber: string;
    diagnosis: string;
    createdAt: string;
    doctorId: { name: string; specialization: string };
  }>;
  followUps: Array<{
    _id: string;
    followUpDate: string;
    status: string;
    notes?: string;
    doctorId: { _id: string; name: string; specialization: string };
  }>;
}

export default function PatientDashboardPage() {
  const { user, loading: authLoading } = useAuth();
  const queryClient = useQueryClient();
  const [rescheduleId, setRescheduleId] = useState<string | null>(null);
  const [newDate, setNewDate] = useState('');
  const [newSession, setNewSession] = useState<'morning' | 'afternoon' | 'evening'>('morning');

  const { data, isLoading, error } = useQuery({
    queryKey: ['patient-dashboard'],
    queryFn: () => apiFetch<PatientDashboardData>('/patients/me/dashboard'),
    enabled: Boolean(user && user.role === 'patient'),
  });

  const handleToggleWhatsApp = async () => {
    if (!data) return;
    try {
      await apiFetch('/patients/me/profile', {
        method: 'PATCH',
        body: JSON.stringify({ whatsappOptIn: !data.patient.whatsappOptIn }),
      });
      await queryClient.invalidateQueries({ queryKey: ['patient-dashboard'] });
      toast.success('Notification preference updated');
    } catch (err) {
      toast.error(err instanceof ApiError ? err.message : 'Update failed');
    }
  };

  const handleCancel = async (id: string) => {
    try {
      await apiFetch(`/appointments/${id}/cancel`, {
        method: 'POST',
        body: JSON.stringify({ reason: 'Cancelled by patient' }),
      });
      await queryClient.invalidateQueries({ queryKey: ['patient-dashboard'] });
      toast.success('Appointment cancelled');
    } catch (err) {
      toast.error(err instanceof ApiError ? err.message : 'Cancel failed');
    }
  };

  const handleReschedule = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!rescheduleId || !newDate) return;
    try {
      await apiFetch(`/appointments/${rescheduleId}/reschedule`, {
        method: 'POST',
        body: JSON.stringify({ appointmentDate: newDate, session: newSession }),
      });
      setRescheduleId(null);
      await queryClient.invalidateQueries({ queryKey: ['patient-dashboard'] });
      toast.success('Appointment rescheduled');
    } catch (err) {
      toast.error(err instanceof ApiError ? err.message : 'Reschedule failed');
    }
  };

  const handleRebookFollowUp = async (followUpId: string) => {
    try {
      await apiFetch(`/follow-ups/${followUpId}/rebook`, {
        method: 'POST',
        body: JSON.stringify({ session: 'morning' }),
      });
      await queryClient.invalidateQueries({ queryKey: ['patient-dashboard'] });
      toast.success('Follow-up appointment booked!');
    } catch (err) {
      toast.error(err instanceof ApiError ? err.message : 'Rebooking failed');
    }
  };

  if (authLoading || isLoading) {
    return (
      <div className="mx-auto max-w-6xl px-4 py-10 space-y-4">
        <Skeleton className="h-28 w-full" />
        <Skeleton className="h-64 w-full" />
      </div>
    );
  }

  if (!user || user.role !== 'patient') {
    return (
      <div className="mx-auto max-w-md px-4 py-16 text-center">
        <Card className="p-8 space-y-4">
          <h1 className="text-xl font-bold text-[#0F172A]">Patient Access Required</h1>
          <p className="text-sm text-slate-600">
            Please log in with your mobile OTP to view your appointments and prescriptions.
          </p>
          <Link href="/login/patient">
            <Button>Go to Patient Login</Button>
          </Link>
        </Card>
      </div>
    );
  }

  if (error || !data) {
    return (
      <div className="mx-auto max-w-md px-4 py-16 text-center text-red-600">
        Failed to load patient dashboard.
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6 lg:px-8 space-y-8">
      {/* Header & Profile */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-[#0F172A]">
            Welcome, {data.patient.fullName}
          </h1>
          <p className="text-sm text-slate-500">
            Patient ID: {data.patient.patientCode} • Mobile: {data.patient.phone}
          </p>
        </div>
        <div className="flex flex-wrap gap-2.5">
          <Button
            variant="outline"
            size="sm"
            onClick={() => void handleToggleWhatsApp()}
          >
            <Bell className="h-4 w-4 text-[#0F766E]" />
            WhatsApp Alerts: {data.patient.whatsappOptIn ? 'ON' : 'OFF'}
          </Button>
          <Link href="/book">
            <Button size="sm">Book New Token</Button>
          </Link>
        </div>
      </div>

      {/* Upcoming Appointments */}
      <section className="space-y-4">
        <h2 className="text-lg font-bold text-[#0F172A] flex items-center gap-2">
          <Calendar className="h-5 w-5 text-[#0F766E]" />
          Upcoming Appointments ({data.upcomingAppointments.length})
        </h2>
        {data.upcomingAppointments.length === 0 ? (
          <Card className="p-6 text-sm text-slate-500">
            No upcoming appointments scheduled.
          </Card>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {data.upcomingAppointments.map((appt) => (
              <Card key={appt._id} className="p-5 space-y-3">
                <div className="flex items-start justify-between">
                  <div>
                    <span className="text-xs font-mono text-slate-400">
                      {appt.bookingId}
                    </span>
                    <h3 className="text-lg font-bold text-[#0F766E]">
                      Token {appt.tokenNumber}
                    </h3>
                    <p className="text-sm font-medium text-[#0F172A]">
                      {appt.doctorId?.name}
                    </p>
                    <p className="text-xs text-slate-500 capitalize">
                      {appt.appointmentDate} • {appt.session} session
                    </p>
                  </div>
                  <Badge variant="info" className="capitalize">
                    {appt.status.replace('_', ' ')}
                  </Badge>
                </div>

                <div className="flex flex-wrap gap-2 pt-2 border-t border-slate-100">
                  <Link href={`/track/${appt.trackingCode}`}>
                    <Button size="sm">
                      <Activity className="h-3.5 w-3.5" /> Track Live
                    </Button>
                  </Link>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => {
                      setRescheduleId(appt._id);
                      setNewDate(appt.appointmentDate);
                    }}
                  >
                    <RefreshCw className="h-3.5 w-3.5" /> Reschedule
                  </Button>
                  <Button
                    variant="ghost"
                    size="sm"
                    className="text-red-600 hover:bg-red-50"
                    onClick={() => void handleCancel(appt._id)}
                  >
                    <XCircle className="h-3.5 w-3.5" /> Cancel
                  </Button>
                </div>
              </Card>
            ))}
          </div>
        )}
      </section>

      {rescheduleId && (
        <Card className="p-5 border-blue-200 bg-blue-50/30">
          <form onSubmit={handleReschedule} className="flex flex-wrap items-end gap-4">
            <div>
              <Label>New Date</Label>
              <Input
                type="date"
                value={newDate}
                onChange={(e) => setNewDate(e.target.value)}
                required
              />
            </div>
            <div>
              <Label>Session</Label>
              <select
                className="h-10 rounded-xl border border-slate-300 bg-white px-3 text-sm"
                value={newSession}
                onChange={(e) =>
                  setNewSession(e.target.value as 'morning' | 'afternoon' | 'evening')
                }
              >
                <option value="morning">Morning</option>
                <option value="afternoon">Afternoon</option>
                <option value="evening">Evening</option>
              </select>
            </div>
            <Button type="submit" size="sm">Confirm Reschedule</Button>
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={() => setRescheduleId(null)}
            >
              Cancel
            </Button>
          </form>
        </Card>
      )}

      {/* Prescriptions & Follow-ups */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <section className="space-y-3">
          <h2 className="text-lg font-bold text-[#0F172A] flex items-center gap-2">
            <FileText className="h-5 w-5 text-[#2563EB]" />
            Digital Prescriptions
          </h2>
          {data.prescriptions.length === 0 ? (
            <Card className="p-6 text-sm text-slate-500">
              No approved prescriptions yet.
            </Card>
          ) : (
            <div className="space-y-3">
              {data.prescriptions.map((rx) => (
                <Card key={rx._id} className="p-4 flex items-center justify-between gap-3">
                  <div>
                    <p className="text-sm font-bold text-[#0F172A]">
                      {rx.prescriptionNumber} — {rx.diagnosis}
                    </p>
                    <p className="text-xs text-slate-500">
                      {rx.doctorId?.name} • {new Date(rx.createdAt).toLocaleDateString()}
                    </p>
                  </div>
                  <div className="flex gap-2">
                    <Link href={`/patient/prescriptions/${rx._id}`}>
                      <Button variant="outline" size="sm">View</Button>
                    </Link>
                    <a
                      href={`${API_BASE_URL}/prescriptions/${rx._id}/pdf`}
                      target="_blank"
                      rel="noreferrer"
                    >
                      <Button size="sm">
                        <Download className="h-3.5 w-3.5" /> PDF
                      </Button>
                    </a>
                  </div>
                </Card>
              ))}
            </div>
          )}
        </section>

        <section className="space-y-3">
          <h2 className="text-lg font-bold text-[#0F172A] flex items-center gap-2">
            <User className="h-5 w-5 text-[#0F766E]" />
            Follow-Up Reminders
          </h2>
          {data.followUps.length === 0 ? (
            <Card className="p-6 text-sm text-slate-500">
              No follow-ups scheduled.
            </Card>
          ) : (
            <div className="space-y-3">
              {data.followUps.map((fu) => (
                <Card key={fu._id} className="p-4 flex items-center justify-between gap-3">
                  <div>
                    <p className="text-sm font-bold text-[#0F172A]">
                      Follow-up: {fu.followUpDate}
                    </p>
                    <p className="text-xs text-slate-500">
                      {fu.doctorId?.name} • Status:{' '}
                      <span className="capitalize font-medium">{fu.status}</span>
                    </p>
                  </div>
                  {['scheduled', 'reminded'].includes(fu.status) && (
                    <Button size="sm" onClick={() => void handleRebookFollowUp(fu._id)}>
                      One-Click Rebook
                    </Button>
                  )}
                </Card>
              ))}
            </div>
          )}
        </section>
      </div>

      {/* Previous Appointments */}
      <section className="space-y-3">
        <h2 className="text-lg font-bold text-[#0F172A]">Appointment History</h2>
        <Card className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-slate-50 text-xs uppercase text-slate-500 border-b border-slate-200">
              <tr>
                <th className="px-4 py-3">Date</th>
                <th className="px-4 py-3">Token</th>
                <th className="px-4 py-3">Doctor</th>
                <th className="px-4 py-3">Session</th>
                <th className="px-4 py-3">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {data.previousAppointments.length === 0 ? (
                <tr>
                  <td colSpan={5} className="px-4 py-6 text-center text-slate-500">
                    No previous visits recorded.
                  </td>
                </tr>
              ) : (
                data.previousAppointments.map((a) => (
                  <tr key={a._id}>
                    <td className="px-4 py-3">{a.appointmentDate}</td>
                    <td className="px-4 py-3 font-semibold">{a.tokenNumber}</td>
                    <td className="px-4 py-3">{a.doctorId?.name}</td>
                    <td className="px-4 py-3 capitalize">{a.session}</td>
                    <td className="px-4 py-3">
                      <Badge className="capitalize">{a.status.replace('_', ' ')}</Badge>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </Card>
      </section>
    </div>
  );
}
