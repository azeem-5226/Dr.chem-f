'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import {
  CheckCircle,
  IndianRupee,
  Printer,
  QrCode,
  Search,
  UserPlus,
} from 'lucide-react';
import { apiFetch, ApiError } from '@/lib/api';
import { useAuth } from '@/components/providers';
import { Badge, Button, Card, Input, Label, Skeleton } from '@/components/ui/primitives';

interface DoctorItem {
  _id: string;
  name: string;
  specialization: string;
  consultationFee: number;
  isAvailableToday: boolean;
}

interface AppointmentRow {
  _id: string;
  bookingId: string;
  tokenNumber: string;
  appointmentDate: string;
  session: string;
  bookingSource: string;
  status: string;
  patientId: { fullName: string; phone: string; patientCode: string };
  doctorId: { _id: string; name: string };
}

export default function ReceptionistDashboardPage() {
  const { user, loading: authLoading } = useAuth();
  const queryClient = useQueryClient();
  const todayStr = new Date().toISOString().slice(0, 10);

  const [tab, setTab] = useState<'queue' | 'walkin' | 'payments' | 'patients'>('queue');
  const [checkInCode, setCheckInCode] = useState('');
  const [patientSearch, setPatientSearch] = useState('');

  // Walk-in form
  const [fullName, setFullName] = useState('');
  const [phone, setPhone] = useState('');
  const [age, setAge] = useState('30');
  const [gender, setGender] = useState<'male' | 'female' | 'other'>('male');
  const [doctorId, setDoctorId] = useState('');
  const [session, setSession] = useState<'morning' | 'afternoon' | 'evening'>('morning');
  const [collectFee, setCollectFee] = useState(true);
  const [payMethod, setPayMethod] = useState<'cash' | 'upi' | 'card'>('cash');
  const [walkInSlip, setWalkInSlip] = useState<{ tokenNumber: string; bookingId: string } | null>(
    null
  );

  const { data: doctors = [] } = useQuery({
    queryKey: ['public-doctors'],
    queryFn: () => apiFetch<DoctorItem[]>('/public/doctors'),
  });

  const activeDoctorId = doctorId || doctors[0]?._id || '';

  const { data: appointments = [], isLoading } = useQuery({
    queryKey: ['reception-appointments', todayStr],
    queryFn: () =>
      apiFetch<AppointmentRow[]>(`/admin/appointments?date=${todayStr}`),
    enabled: Boolean(user && ['receptionist', 'super_admin'].includes(user.role)),
    refetchInterval: 15000,
  });

  const { data: paymentsData } = useQuery({
    queryKey: ['reception-payments'],
    queryFn: () =>
      apiFetch<{
        payments: Array<{
          _id: string;
          receiptNumber: string;
          amount: number;
          method: string;
          status: string;
          createdAt: string;
          patientId: { fullName: string; phone: string };
          doctorId: { name: string };
        }>;
        totalCollected: number;
      }>('/payments'),
    enabled: Boolean(user && ['receptionist', 'super_admin'].includes(user.role)),
  });

  const { data: searchedPatients = [] } = useQuery({
    queryKey: ['patient-search', patientSearch],
    queryFn: () =>
      apiFetch<
        Array<{
          _id: string;
          patientCode: string;
          fullName: string;
          phone: string;
          age: number;
          gender: string;
        }>
      >(`/patients/search?q=${encodeURIComponent(patientSearch)}`),
    enabled: Boolean(user && tab === 'patients'),
  });

  const handleCheckIn = async (idOrCode: string) => {
    try {
      await apiFetch(`/appointments/${encodeURIComponent(idOrCode)}/arrive`, {
        method: 'POST',
      });
      setCheckInCode('');
      await queryClient.invalidateQueries({ queryKey: ['reception-appointments'] });
      toast.success('Patient checked in to live queue');
    } catch (err) {
      toast.error(err instanceof ApiError ? err.message : 'Check-in failed');
    }
  };

  const handleWalkInSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const doc = doctors.find((d) => d._id === activeDoctorId);
    try {
      const res = await apiFetch<{
        tokenNumber: string;
        appointment: { bookingId: string };
      }>('/appointments/walk-in', {
        method: 'POST',
        body: JSON.stringify({
          fullName,
          phone,
          age: Number(age),
          gender,
          doctorId: activeDoctorId,
          appointmentDate: todayStr,
          session,
          isExistingPatient: false,
          whatsappConsent: true,
          ...(collectFee
            ? {
                collectPayment: {
                  amount: doc?.consultationFee ?? 500,
                  method: payMethod,
                },
              }
            : {}),
        }),
      });
      setWalkInSlip({
        tokenNumber: res.tokenNumber,
        bookingId: res.appointment.bookingId,
      });
      setFullName('');
      setPhone('');
      await queryClient.invalidateQueries({ queryKey: ['reception-appointments'] });
      await queryClient.invalidateQueries({ queryKey: ['reception-payments'] });
      toast.success(`Walk-in Token ${res.tokenNumber} issued`);
    } catch (err) {
      toast.error(err instanceof ApiError ? err.message : 'Walk-in booking failed');
    }
  };

  const handleToggleDoctor = async (doc: DoctorItem) => {
    try {
      await apiFetch(`/admin/doctors/${doc._id}/availability`, {
        method: 'PATCH',
        body: JSON.stringify({ isAvailableToday: !doc.isAvailableToday }),
      });
      await queryClient.invalidateQueries({ queryKey: ['public-doctors'] });
      toast.success(`Updated ${doc.name} availability`);
    } catch (err) {
      toast.error(err instanceof ApiError ? err.message : 'Update failed');
    }
  };

  if (authLoading || isLoading) {
    return (
      <div className="mx-auto max-w-7xl px-4 py-10">
        <Skeleton className="h-64 w-full" />
      </div>
    );
  }

  if (!user || !['receptionist', 'super_admin'].includes(user.role)) {
    return (
      <div className="mx-auto max-w-md px-4 py-16 text-center">
        <Card className="p-8 space-y-4">
          <h1 className="text-xl font-bold text-[#0F172A]">Receptionist Access Required</h1>
          <Link href="/login/staff">
            <Button>Go to Staff Login</Button>
          </Link>
        </Card>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8 space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-[#0F172A]">Receptionist Desk</h1>
          <p className="text-sm text-slate-500">
            Unified online + walk-in queue, QR check-in, and fee collection
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          {(['queue', 'walkin', 'payments', 'patients'] as const).map((t) => (
            <Button
              key={t}
              size="sm"
              variant={tab === t ? 'primary' : 'outline'}
              onClick={() => setTab(t)}
              className="capitalize"
            >
              {t === 'walkin' ? 'Walk-In Token' : t}
            </Button>
          ))}
        </div>
      </div>

      {/* Doctor Availability Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        {doctors.map((doc) => (
          <Card key={doc._id} className="p-4 flex items-center justify-between">
            <div>
              <p className="text-sm font-bold text-[#0F172A]">{doc.name}</p>
              <p className="text-xs text-slate-500">{doc.specialization}</p>
            </div>
            <Button
              size="sm"
              variant={doc.isAvailableToday ? 'outline' : 'secondary'}
              onClick={() => void handleToggleDoctor(doc)}
            >
              {doc.isAvailableToday ? 'Available' : 'Mark Available'}
            </Button>
          </Card>
        ))}
      </div>

      {tab === 'queue' && (
        <div className="space-y-4">
          <Card className="p-4 flex flex-wrap items-center gap-3">
            <QrCode className="h-5 w-5 text-[#0F766E]" />
            <Input
              className="max-w-xs"
              placeholder="Scan QR / Enter Booking ID..."
              value={checkInCode}
              onChange={(e) => setCheckInCode(e.target.value)}
            />
            <Button
              size="sm"
              onClick={() => checkInCode && void handleCheckIn(checkInCode)}
            >
              Confirm Arrival
            </Button>
          </Card>

          <Card className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-slate-50 text-xs uppercase text-slate-500 border-b border-slate-200">
                <tr>
                  <th className="px-4 py-3">Token</th>
                  <th className="px-4 py-3">Patient</th>
                  <th className="px-4 py-3">Doctor</th>
                  <th className="px-4 py-3">Session</th>
                  <th className="px-4 py-3">Source</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {appointments.map((a) => (
                  <tr key={a._id}>
                    <td className="px-4 py-3 font-bold text-[#0F766E]">{a.tokenNumber}</td>
                    <td className="px-4 py-3">
                      <p className="font-semibold">{a.patientId?.fullName}</p>
                      <p className="text-xs text-slate-500">{a.patientId?.phone}</p>
                    </td>
                    <td className="px-4 py-3">{a.doctorId?.name}</td>
                    <td className="px-4 py-3 capitalize">{a.session}</td>
                    <td className="px-4 py-3 capitalize text-xs">{a.bookingSource.replace('_', '-')}</td>
                    <td className="px-4 py-3">
                      <Badge className="capitalize">{a.status.replace('_', ' ')}</Badge>
                    </td>
                    <td className="px-4 py-3 text-right">
                      {a.status === 'booked' && (
                        <Button size="sm" onClick={() => void handleCheckIn(a._id)}>
                          <CheckCircle className="h-3.5 w-3.5" /> Mark Arrived
                        </Button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </Card>
        </div>
      )}

      {tab === 'walkin' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <Card className="p-6 lg:col-span-7">
            <h2 className="text-lg font-bold text-[#0F172A] mb-4 flex items-center gap-2">
              <UserPlus className="h-5 w-5 text-[#0F766E]" />
              Walk-In Registration & Token
            </h2>
            <form onSubmit={handleWalkInSubmit} className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <Label>Patient Name</Label>
                  <Input
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    required
                  />
                </div>
                <div>
                  <Label>Mobile Number</Label>
                  <Input
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    required
                  />
                </div>
                <div>
                  <Label>Age</Label>
                  <Input
                    type="number"
                    value={age}
                    onChange={(e) => setAge(e.target.value)}
                    required
                  />
                </div>
                <div>
                  <Label>Gender</Label>
                  <select
                    className="w-full h-10 rounded-xl border border-slate-300 bg-white px-3 text-sm"
                    value={gender}
                    onChange={(e) => setGender(e.target.value as 'male' | 'female' | 'other')}
                  >
                    <option value="male">Male</option>
                    <option value="female">Female</option>
                    <option value="other">Other</option>
                  </select>
                </div>
                <div>
                  <Label>Doctor</Label>
                  <select
                    className="w-full h-10 rounded-xl border border-slate-300 bg-white px-3 text-sm"
                    value={activeDoctorId}
                    onChange={(e) => setDoctorId(e.target.value)}
                  >
                    {doctors.map((d) => (
                      <option key={d._id} value={d._id}>
                        {d.name} (₹{d.consultationFee})
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <Label>Session</Label>
                  <select
                    className="w-full h-10 rounded-xl border border-slate-300 bg-white px-3 text-sm"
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

              <div className="flex flex-wrap items-center gap-4 pt-2">
                <label className="flex items-center gap-2 text-sm">
                  <input
                    type="checkbox"
                    checked={collectFee}
                    onChange={(e) => setCollectFee(e.target.checked)}
                  />
                  Collect consultation fee now
                </label>
                {collectFee && (
                  <select
                    className="h-9 rounded-lg border border-slate-300 bg-white px-3 text-sm"
                    value={payMethod}
                    onChange={(e) => setPayMethod(e.target.value as 'cash' | 'upi' | 'card')}
                  >
                    <option value="cash">Cash</option>
                    <option value="upi">UPI</option>
                    <option value="card">Card</option>
                  </select>
                )}
              </div>

              <Button type="submit" size="lg">Generate Walk-In Token</Button>
            </form>
          </Card>

          {walkInSlip && (
            <Card className="p-6 lg:col-span-5 text-center space-y-4">
              <Badge variant="success">Token Slip Ready</Badge>
              <h3 className="text-4xl font-extrabold text-[#0F766E]">
                {walkInSlip.tokenNumber}
              </h3>
              <p className="text-xs font-mono text-slate-500">
                Booking ID: {walkInSlip.bookingId}
              </p>
              <Button variant="outline" onClick={() => window.print()}>
                <Printer className="h-4 w-4" /> Print Token Slip
              </Button>
            </Card>
          )}
        </div>
      )}

      {tab === 'payments' && (
        <Card className="p-6 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-bold text-[#0F172A] flex items-center gap-2">
              <IndianRupee className="h-5 w-5 text-[#0F766E]" />
              Payment Collection Records
            </h2>
            <Badge variant="success">
              Total Collected: ₹{paymentsData?.totalCollected ?? 0}
            </Badge>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-slate-50 text-xs uppercase text-slate-500 border-b border-slate-200">
                <tr>
                  <th className="px-4 py-3">Receipt</th>
                  <th className="px-4 py-3">Patient</th>
                  <th className="px-4 py-3">Doctor</th>
                  <th className="px-4 py-3">Amount</th>
                  <th className="px-4 py-3">Method</th>
                  <th className="px-4 py-3">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {(paymentsData?.payments || []).map((p) => (
                  <tr key={p._id}>
                    <td className="px-4 py-3 font-mono text-xs">{p.receiptNumber}</td>
                    <td className="px-4 py-3">{p.patientId?.fullName}</td>
                    <td className="px-4 py-3">{p.doctorId?.name}</td>
                    <td className="px-4 py-3 font-bold">₹{p.amount}</td>
                    <td className="px-4 py-3 uppercase text-xs">{p.method}</td>
                    <td className="px-4 py-3">
                      <Badge variant="success">{p.status}</Badge>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
      )}

      {tab === 'patients' && (
        <Card className="p-6 space-y-4">
          <div className="flex items-center gap-3">
            <Search className="h-5 w-5 text-slate-400" />
            <Input
              className="max-w-md"
              placeholder="Search by name, phone, or patient code..."
              value={patientSearch}
              onChange={(e) => setPatientSearch(e.target.value)}
            />
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-slate-50 text-xs uppercase text-slate-500 border-b border-slate-200">
                <tr>
                  <th className="px-4 py-3">Code</th>
                  <th className="px-4 py-3">Name</th>
                  <th className="px-4 py-3">Phone</th>
                  <th className="px-4 py-3">Age / Gender</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {searchedPatients.map((pt) => (
                  <tr key={pt._id}>
                    <td className="px-4 py-3 font-mono text-xs">{pt.patientCode}</td>
                    <td className="px-4 py-3 font-semibold">{pt.fullName}</td>
                    <td className="px-4 py-3">{pt.phone}</td>
                    <td className="px-4 py-3 capitalize">
                      {pt.age}y / {pt.gender}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
      )}
    </div>
  );
}
