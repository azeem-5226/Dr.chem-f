'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import {
  Activity,
  Bell,
  Calendar,
  CheckCircle2,
  FilePlus2,
  Pause,
  Play,
  Plus,
  RotateCcw,
  SkipForward,
  StopCircle,
  Trash2,
} from 'lucide-react';
import { apiFetch, ApiError } from '@/lib/api';
import { getSocket } from '@/lib/socket';
import { useAuth } from '@/components/providers';
import { Badge, Button, Card, Input, Label, Skeleton } from '@/components/ui/primitives';

interface QueueAppointment {
  _id: string;
  bookingId: string;
  tokenNumber: string;
  tokenSeq: number;
  status: string;
  bookingSource: string;
  reasonForVisit?: string;
  patientId: {
    _id: string;
    fullName: string;
    phone: string;
    age: number;
    gender: string;
    patientCode: string;
  };
}

interface DoctorQueueResponse {
  doctor: { _id: string; name: string; specialization: string };
  appointmentDate: string;
  session: 'morning' | 'afternoon' | 'evening';
  queueSession: {
    status: 'not_started' | 'active' | 'paused' | 'ended';
    currentTokenNumber: string | null;
    currentAppointmentId?: string;
    avgConsultationMinutes: number;
    version: number;
  };
  stats: {
    todayAppointments: number;
    waitingPatients: number;
    completedConsultations: number;
    cancelledAppointments: number;
    currentTokenNumber: string | null;
    avgConsultationMinutes: number;
    pendingFollowUps: number;
  };
  appointments: QueueAppointment[];
}

interface MedicineRow {
  name: string;
  dosage: string;
  frequency: string;
  duration: string;
  instructions: string;
}

export default function DoctorDashboardPage() {
  const { user, loading: authLoading } = useAuth();
  const queryClient = useQueryClient();
  const todayStr = new Date().toISOString().slice(0, 10);

  const [date, setDate] = useState(todayStr);
  const [session, setSession] = useState<'morning' | 'afternoon' | 'evening'>('morning');
  const [rxAppt, setRxAppt] = useState<QueueAppointment | null>(null);

  // Prescription form state
  const [symptoms, setSymptoms] = useState('');
  const [clinicalFindings, setClinicalFindings] = useState('');
  const [diagnosis, setDiagnosis] = useState('');
  const [testsText, setTestsText] = useState('');
  const [doctorNotes, setDoctorNotes] = useState('');
  const [followUpPreset, setFollowUpPreset] = useState<'none' | '3' | '7' | '15' | '30' | 'custom'>('7');
  const [customFollowUpDate, setCustomFollowUpDate] = useState('');
  const [medicines, setMedicines] = useState<MedicineRow[]>([
    { name: '', dosage: '', frequency: '1-0-1', duration: '5 days', instructions: 'After food' },
  ]);
  const [savingRx, setSavingRx] = useState(false);

  const { data, isLoading } = useQuery({
    queryKey: ['doctor-queue', user?.doctorId, date, session],
    queryFn: () =>
      apiFetch<DoctorQueueResponse>(
        `/queues/state?doctorId=${user?.doctorId}&date=${date}&session=${session}`
      ),
    enabled: Boolean(user?.role === 'doctor' && user?.doctorId),
    refetchInterval: 15000,
  });

  useEffect(() => {
    if (!user?.doctorId) return;
    const socket = getSocket();
    socket.emit('join:doctor_queue', user.doctorId);

    const onUpdate = () => {
      void queryClient.invalidateQueries({ queryKey: ['doctor-queue'] });
    };
    socket.on('queue:update', onUpdate);
    return () => {
      socket.off('queue:update', onUpdate);
    };
  }, [user?.doctorId, queryClient]);

  const runQueueAction = async (endpoint: string, includeVersion = false) => {
    if (!user?.doctorId) return;
    try {
      await apiFetch(endpoint, {
        method: 'POST',
        body: JSON.stringify({
          doctorId: user.doctorId,
          appointmentDate: date,
          session,
          ...(includeVersion && data ? { expectedVersion: data.queueSession.version } : {}),
        }),
      });
      await queryClient.invalidateQueries({ queryKey: ['doctor-queue'] });
      toast.success('Queue updated');
    } catch (err) {
      toast.error(err instanceof ApiError ? err.message : 'Queue action failed');
    }
  };

  const runApptAction = async (apptId: string, action: 'recall' | 'skip' | 'restore' | 'complete') => {
    try {
      await apiFetch(`/queues/${apptId}/${action}`, { method: 'POST' });
      await queryClient.invalidateQueries({ queryKey: ['doctor-queue'] });
      toast.success(`Token ${action} completed`);
    } catch (err) {
      toast.error(err instanceof ApiError ? err.message : 'Action failed');
    }
  };

  const handleSavePrescription = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!rxAppt) return;
    const validMeds = medicines.filter((m) => m.name.trim() && m.dosage.trim());
    if (validMeds.length === 0) {
      toast.error('Add at least one medicine');
      return;
    }

    let computedFollowUpDate: string | undefined;
    if (followUpPreset === 'custom' && customFollowUpDate) {
      computedFollowUpDate = customFollowUpDate;
    } else if (followUpPreset !== 'none' && followUpPreset !== 'custom') {
      const d = new Date();
      d.setDate(d.getDate() + Number(followUpPreset));
      computedFollowUpDate = d.toISOString().slice(0, 10);
    }

    setSavingRx(true);
    try {
      await apiFetch('/prescriptions', {
        method: 'POST',
        body: JSON.stringify({
          appointmentId: rxAppt._id,
          symptoms,
          clinicalFindings,
          diagnosis,
          medicines: validMeds,
          recommendedTests: testsText
            .split(',')
            .map((t) => t.trim())
            .filter(Boolean),
          doctorNotes,
          followUpDate: computedFollowUpDate,
          approve: true,
        }),
      });

      if (followUpPreset !== 'none') {
        await apiFetch('/follow-ups', {
          method: 'POST',
          body: JSON.stringify({
            appointmentId: rxAppt._id,
            daysAfterConsultation:
              followUpPreset === 'custom' ? 7 : Number(followUpPreset),
            customDate: computedFollowUpDate,
          }),
        });
      }

      toast.success('Prescription approved & PDF generated!');
      setRxAppt(null);
      setSymptoms('');
      setClinicalFindings('');
      setDiagnosis('');
      setTestsText('');
      setDoctorNotes('');
      setMedicines([
        { name: '', dosage: '', frequency: '1-0-1', duration: '5 days', instructions: 'After food' },
      ]);
      await queryClient.invalidateQueries({ queryKey: ['doctor-queue'] });
    } catch (err) {
      toast.error(err instanceof ApiError ? err.message : 'Failed to save prescription');
    } finally {
      setSavingRx(false);
    }
  };

  if (authLoading || isLoading) {
    return (
      <div className="mx-auto max-w-7xl px-4 py-10 space-y-4">
        <Skeleton className="h-24 w-full" />
        <Skeleton className="h-80 w-full" />
      </div>
    );
  }

  if (!user || user.role !== 'doctor') {
    return (
      <div className="mx-auto max-w-md px-4 py-16 text-center">
        <Card className="p-8 space-y-4">
          <h1 className="text-xl font-bold text-[#0F172A]">Doctor Access Required</h1>
          <Link href="/login/staff">
            <Button>Go to Staff Login</Button>
          </Link>
        </Card>
      </div>
    );
  }

  const stats = data?.stats;
  const qs = data?.queueSession;

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8 space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-[#0F172A]">
            Doctor Dashboard — {data?.doctor.name || user.name}
          </h1>
          <p className="text-sm text-slate-500">{data?.doctor.specialization}</p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <Input
            type="date"
            value={date}
            onChange={(e) => setDate(e.target.value)}
            className="w-40"
          />
          <select
            className="h-10 rounded-xl border border-slate-300 bg-white px-3 text-sm"
            value={session}
            onChange={(e) =>
              setSession(e.target.value as 'morning' | 'afternoon' | 'evening')
            }
          >
            <option value="morning">Morning</option>
            <option value="afternoon">Afternoon</option>
            <option value="evening">Evening</option>
          </select>
        </div>
      </div>

      {/* 7 KPI Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-3">
        {[
          { label: 'Today Total', value: stats?.todayAppointments ?? 0 },
          { label: 'Waiting', value: stats?.waitingPatients ?? 0 },
          { label: 'Completed', value: stats?.completedConsultations ?? 0 },
          { label: 'Cancelled', value: stats?.cancelledAppointments ?? 0 },
          { label: 'Current Token', value: stats?.currentTokenNumber || '—', highlight: true },
          { label: 'Avg Consult', value: `${stats?.avgConsultationMinutes ?? 10}m` },
          { label: 'Follow-ups', value: stats?.pendingFollowUps ?? 0 },
        ].map((card) => (
          <Card key={card.label} className="p-4">
            <p className="text-[11px] font-medium text-slate-500">{card.label}</p>
            <p
              className={`mt-1 text-xl font-bold ${
                card.highlight ? 'text-[#0F766E]' : 'text-[#0F172A]'
              }`}
            >
              {card.value}
            </p>
          </Card>
        ))}
      </div>

      {/* Queue Controls */}
      <Card className="p-5 flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <Badge
            variant={
              qs?.status === 'active'
                ? 'success'
                : qs?.status === 'paused'
                ? 'warning'
                : 'default'
            }
            className="capitalize px-3 py-1"
          >
            Queue: {qs?.status?.replace('_', ' ') || 'not started'}
          </Badge>
          <span className="text-sm text-slate-600">
            Now Serving:{' '}
            <strong className="text-[#0F766E]">{qs?.currentTokenNumber || 'None'}</strong>
          </span>
        </div>

        <div className="flex flex-wrap gap-2">
          {qs?.status === 'not_started' && (
            <Button onClick={() => void runQueueAction('/queues/start')}>
              <Play className="h-4 w-4" /> Start Queue
            </Button>
          )}
          <Button
            onClick={() => void runQueueAction('/queues/next', true)}
            disabled={qs?.status === 'paused' || qs?.status === 'ended'}
          >
            <Activity className="h-4 w-4" /> Call Next Patient
          </Button>
          {qs?.status === 'active' && (
            <Button variant="outline" onClick={() => void runQueueAction('/queues/pause')}>
              <Pause className="h-4 w-4" /> Pause
            </Button>
          )}
          {qs?.status === 'paused' && (
            <Button variant="secondary" onClick={() => void runQueueAction('/queues/resume')}>
              <Play className="h-4 w-4" /> Resume
            </Button>
          )}
          {qs?.status !== 'ended' && (
            <Button variant="danger" onClick={() => void runQueueAction('/queues/end')}>
              <StopCircle className="h-4 w-4" /> End Session
            </Button>
          )}
        </div>
      </Card>

      {/* Queue Table */}
      <Card className="overflow-x-auto">
        <table className="w-full text-left text-sm">
          <thead className="bg-slate-50 text-xs uppercase text-slate-500 border-b border-slate-200">
            <tr>
              <th className="px-4 py-3">Token</th>
              <th className="px-4 py-3">Patient</th>
              <th className="px-4 py-3">Source</th>
              <th className="px-4 py-3">Reason</th>
              <th className="px-4 py-3">Status</th>
              <th className="px-4 py-3 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {(data?.appointments || []).length === 0 ? (
              <tr>
                <td colSpan={6} className="px-4 py-8 text-center text-slate-500">
                  No appointments in this session yet.
                </td>
              </tr>
            ) : (
              data?.appointments.map((appt) => (
                <tr key={appt._id} className="hover:bg-slate-50/60">
                  <td className="px-4 py-3 font-bold text-[#0F766E]">{appt.tokenNumber}</td>
                  <td className="px-4 py-3">
                    <p className="font-semibold text-[#0F172A]">{appt.patientId?.fullName}</p>
                    <p className="text-xs text-slate-500">
                      {appt.patientId?.age}y • {appt.patientId?.gender} • {appt.patientId?.patientCode}
                    </p>
                  </td>
                  <td className="px-4 py-3 capitalize text-xs">{appt.bookingSource.replace('_', '-')}</td>
                  <td className="px-4 py-3 text-slate-600">{appt.reasonForVisit || '—'}</td>
                  <td className="px-4 py-3">
                    <Badge
                      variant={
                        appt.status === 'in_consultation'
                          ? 'info'
                          : appt.status === 'completed'
                          ? 'success'
                          : appt.status === 'skipped' || appt.status === 'cancelled'
                          ? 'warning'
                          : 'default'
                      }
                      className="capitalize"
                    >
                      {appt.status.replace('_', ' ')}
                    </Badge>
                  </td>
                  <td className="px-4 py-3 text-right">
                    <div className="inline-flex flex-wrap justify-end gap-1.5">
                      {['booked', 'arrived', 'in_consultation'].includes(appt.status) && (
                        <>
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => void runApptAction(appt._id, 'recall')}
                          >
                            <Bell className="h-3.5 w-3.5" /> Recall
                          </Button>
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => void runApptAction(appt._id, 'skip')}
                          >
                            <SkipForward className="h-3.5 w-3.5" /> Skip
                          </Button>
                        </>
                      )}
                      {appt.status === 'skipped' && (
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => void runApptAction(appt._id, 'restore')}
                        >
                          <RotateCcw className="h-3.5 w-3.5" /> Restore
                        </Button>
                      )}
                      {['in_consultation', 'arrived', 'completed'].includes(appt.status) && (
                        <Button
                          size="sm"
                          variant="secondary"
                          onClick={() => setRxAppt(appt)}
                        >
                          <FilePlus2 className="h-3.5 w-3.5" /> Rx
                        </Button>
                      )}
                      {appt.status === 'in_consultation' && (
                        <Button
                          size="sm"
                          onClick={() => void runApptAction(appt._id, 'complete')}
                        >
                          <CheckCircle2 className="h-3.5 w-3.5" /> Complete
                        </Button>
                      )}
                    </div>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </Card>

      {/* Digital Prescription Modal */}
      {rxAppt && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 overflow-y-auto">
          <Card className="w-full max-w-3xl max-h-[90vh] overflow-y-auto p-6 space-y-5">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div>
                <h2 className="text-lg font-bold text-[#0F172A]">
                  Digital Prescription — {rxAppt.patientId.fullName} ({rxAppt.tokenNumber})
                </h2>
                <p className="text-xs text-slate-500">
                  Doctor approval generates a private A4 PDF and notifies the patient.
                </p>
              </div>
              <Button variant="ghost" size="sm" onClick={() => setRxAppt(null)}>
                Close
              </Button>
            </div>

            <form onSubmit={handleSavePrescription} className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <Label>Symptoms</Label>
                  <Input
                    value={symptoms}
                    onChange={(e) => setSymptoms(e.target.value)}
                    placeholder="e.g. Fever, cough for 3 days"
                    required
                  />
                </div>
                <div>
                  <Label>Diagnosis</Label>
                  <Input
                    value={diagnosis}
                    onChange={(e) => setDiagnosis(e.target.value)}
                    placeholder="e.g. Acute Upper Respiratory Infection"
                    required
                  />
                </div>
              </div>

              <div>
                <Label>Clinical Findings</Label>
                <Input
                  value={clinicalFindings}
                  onChange={(e) => setClinicalFindings(e.target.value)}
                  placeholder="Temp 100.4F, Throat congested, Chest clear"
                />
              </div>

              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <Label className="mb-0">Medicines</Label>
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    onClick={() =>
                      setMedicines([
                        ...medicines,
                        { name: '', dosage: '', frequency: '1-0-1', duration: '5 days', instructions: '' },
                      ])
                    }
                  >
                    <Plus className="h-3.5 w-3.5" /> Add Medicine
                  </Button>
                </div>

                {medicines.map((med, idx) => (
                  <div key={idx} className="grid grid-cols-1 sm:grid-cols-12 gap-2 items-center">
                    <Input
                      className="sm:col-span-3"
                      placeholder="Medicine name"
                      value={med.name}
                      onChange={(e) => {
                        const copy = [...medicines];
                        copy[idx].name = e.target.value;
                        setMedicines(copy);
                      }}
                      required
                    />
                    <Input
                      className="sm:col-span-2"
                      placeholder="Dosage"
                      value={med.dosage}
                      onChange={(e) => {
                        const copy = [...medicines];
                        copy[idx].dosage = e.target.value;
                        setMedicines(copy);
                      }}
                      required
                    />
                    <Input
                      className="sm:col-span-2"
                      placeholder="1-0-1"
                      value={med.frequency}
                      onChange={(e) => {
                        const copy = [...medicines];
                        copy[idx].frequency = e.target.value;
                        setMedicines(copy);
                      }}
                      required
                    />
                    <Input
                      className="sm:col-span-2"
                      placeholder="5 days"
                      value={med.duration}
                      onChange={(e) => {
                        const copy = [...medicines];
                        copy[idx].duration = e.target.value;
                        setMedicines(copy);
                      }}
                      required
                    />
                    <Input
                      className="sm:col-span-2"
                      placeholder="Instructions"
                      value={med.instructions}
                      onChange={(e) => {
                        const copy = [...medicines];
                        copy[idx].instructions = e.target.value;
                        setMedicines(copy);
                      }}
                    />
                    <button
                      type="button"
                      className="sm:col-span-1 text-red-500 hover:text-red-700 p-2"
                      onClick={() =>
                        medicines.length > 1 &&
                        setMedicines(medicines.filter((_, i) => i !== idx))
                      }
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                ))}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <Label>Recommended Tests (comma-separated)</Label>
                  <Input
                    value={testsText}
                    onChange={(e) => setTestsText(e.target.value)}
                    placeholder="CBC, CRP"
                  />
                </div>
                <div>
                  <Label>Follow-Up Schedule</Label>
                  <div className="flex gap-2">
                    <select
                      className="h-10 flex-1 rounded-xl border border-slate-300 bg-white px-3 text-sm"
                      value={followUpPreset}
                      onChange={(e) =>
                        setFollowUpPreset(
                          e.target.value as 'none' | '3' | '7' | '15' | '30' | 'custom'
                        )
                      }
                    >
                      <option value="7">7 Days (Default)</option>
                      <option value="3">3 Days</option>
                      <option value="15">15 Days</option>
                      <option value="30">30 Days</option>
                      <option value="custom">Custom Date</option>
                      <option value="none">No Follow-up</option>
                    </select>
                    {followUpPreset === 'custom' && (
                      <Input
                        type="date"
                        value={customFollowUpDate}
                        onChange={(e) => setCustomFollowUpDate(e.target.value)}
                      />
                    )}
                  </div>
                </div>
              </div>

              <div>
                <Label>Doctor Advice / Notes</Label>
                <Input
                  value={doctorNotes}
                  onChange={(e) => setDoctorNotes(e.target.value)}
                  placeholder="Rest, hydration, return earlier if fever persists"
                />
              </div>

              <div className="flex justify-end gap-3 pt-3 border-t border-slate-100">
                <Button type="button" variant="outline" onClick={() => setRxAppt(null)}>
                  Cancel
                </Button>
                <Button type="submit" disabled={savingRx}>
                  <Calendar className="h-4 w-4" />
                  {savingRx ? 'Approving & Generating PDF...' : 'Approve Prescription & Save'}
                </Button>
              </div>
            </form>
          </Card>
        </div>
      )}
    </div>
  );
}
