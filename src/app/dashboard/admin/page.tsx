'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {
  Download,
  FileSpreadsheet,
  Plus,
  Settings as SettingsIcon,
  Shield,
  Users,
} from 'lucide-react';
import { API_BASE_URL, apiFetch, ApiError } from '@/lib/api';
import { useAuth } from '@/components/providers';
import { Badge, Button, Card, Input, Label, Skeleton } from '@/components/ui/primitives';

interface AdminOverview {
  totalPatients: number;
  totalDoctors: number;
  totalStaff: number;
  todayAppointments: number;
  todayCompleted: number;
  totalRevenue: number;
  pendingFollowUps: number;
}

interface AnalyticsData {
  summary: {
    totalAppointments: number;
    completedAppointments: number;
    cancelledAppointments: number;
    cancellationRate: number;
    newPatients: number;
    returningPatients: number;
    averageConsultationMinutes: number;
    totalRevenue: number;
    followUpCompletionRate: number;
  };
  dailyTrend: Array<{ date: string; total: number; completed: number }>;
  doctorBreakdown: Array<{ doctorName: string; total: number; completed: number }>;
  sessionDistribution: Array<{ session: string; count: number }>;
}

export default function SuperAdminDashboardPage() {
  const { user, loading: authLoading } = useAuth();
  const queryClient = useQueryClient();
  const [tab, setTab] = useState<'analytics' | 'doctors' | 'staff' | 'notifications' | 'audit'>('analytics');
  const [fromDate, setFromDate] = useState('2026-01-01');
  const [toDate, setToDate] = useState('2027-12-31');

  // New Doctor Form
  const [docName, setDocName] = useState('');
  const [docEmail, setDocEmail] = useState('');
  const [docPass, setDocPass] = useState('');
  const [docSpec, setDocSpec] = useState('');
  const [docQual, setDocQual] = useState('MBBS, MD');
  const [docReg, setDocReg] = useState('');
  const [docPrefix, setDocPrefix] = useState('D');
  const [docFee, setDocFee] = useState('500');

  // New Receptionist Form
  const [recName, setRecName] = useState('');
  const [recEmail, setRecEmail] = useState('');
  const [recPass, setRecPass] = useState('');

  const isAdmin = Boolean(user?.role === 'super_admin');

  const { data: overview, isLoading } = useQuery({
    queryKey: ['admin-overview'],
    queryFn: () => apiFetch<AdminOverview>('/admin/overview'),
    enabled: isAdmin,
  });

  const { data: analytics } = useQuery({
    queryKey: ['admin-analytics', fromDate, toDate],
    queryFn: () =>
      apiFetch<AnalyticsData>(`/admin/analytics?from=${fromDate}&to=${toDate}`),
    enabled: isAdmin && tab === 'analytics',
  });

  const { data: doctors = [] } = useQuery({
    queryKey: ['public-doctors'],
    queryFn: () =>
      apiFetch<
        Array<{
          _id: string;
          name: string;
          specialization: string;
          tokenPrefix: string;
          consultationFee: number;
          dailyTokenLimit: number;
          isAvailableToday: boolean;
        }>
      >('/public/doctors'),
    enabled: isAdmin && tab === 'doctors',
  });

  const { data: staff = [] } = useQuery({
    queryKey: ['admin-staff'],
    queryFn: () =>
      apiFetch<
        Array<{
          _id: string;
          staffCode: string;
          name: string;
          roleTitle: string;
          department: string;
        }>
      >('/admin/staff'),
    enabled: isAdmin && tab === 'staff',
  });

  const { data: notifications = [] } = useQuery({
    queryKey: ['admin-notifications'],
    queryFn: () =>
      apiFetch<
        Array<{
          _id: string;
          eventType: string;
          recipientPhone: string;
          status: string;
          isSimulated: boolean;
          createdAt: string;
        }>
      >('/admin/notifications'),
    enabled: isAdmin && tab === 'notifications',
  });

  const { data: auditLogs = [] } = useQuery({
    queryKey: ['admin-audit-logs'],
    queryFn: () =>
      apiFetch<
        Array<{
          _id: string;
          action: string;
          resourceType: string;
          actorRole: string;
          createdAt: string;
        }>
      >('/admin/audit-logs'),
    enabled: isAdmin && tab === 'audit',
  });

  const handleCreateDoctor = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await apiFetch('/admin/doctors', {
        method: 'POST',
        body: JSON.stringify({
          name: docName,
          email: docEmail,
          password: docPass,
          specialization: docSpec,
          qualification: docQual,
          registrationNumber: docReg,
          tokenPrefix: docPrefix,
          consultationFee: Number(docFee),
        }),
      });
      toast.success('Doctor added successfully');
      setDocName('');
      setDocEmail('');
      setDocPass('');
      setDocReg('');
      await queryClient.invalidateQueries({ queryKey: ['public-doctors'] });
      await queryClient.invalidateQueries({ queryKey: ['admin-overview'] });
    } catch (err) {
      toast.error(err instanceof ApiError ? err.message : 'Failed to create doctor');
    }
  };

  const handleCreateReceptionist = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await apiFetch('/admin/staff/receptionists', {
        method: 'POST',
        body: JSON.stringify({
          name: recName,
          email: recEmail,
          password: recPass,
        }),
      });
      toast.success('Receptionist added successfully');
      setRecName('');
      setRecEmail('');
      setRecPass('');
      await queryClient.invalidateQueries({ queryKey: ['admin-staff'] });
    } catch (err) {
      toast.error(err instanceof ApiError ? err.message : 'Failed to add receptionist');
    }
  };

  if (authLoading || isLoading) {
    return (
      <div className="mx-auto max-w-7xl px-4 py-10">
        <Skeleton className="h-64 w-full" />
      </div>
    );
  }

  if (!isAdmin) {
    return (
      <div className="mx-auto max-w-md px-4 py-16 text-center">
        <Card className="p-8 space-y-4">
          <h1 className="text-xl font-bold text-[#0F172A]">Super Admin Access Required</h1>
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
          <h1 className="text-2xl font-bold text-[#0F172A]">Super Admin Console</h1>
          <p className="text-sm text-slate-500">
            Clinic-wide analytics, staff & doctor management, WhatsApp logs, and audit trails
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          {(['analytics', 'doctors', 'staff', 'notifications', 'audit'] as const).map((t) => (
            <Button
              key={t}
              size="sm"
              variant={tab === t ? 'primary' : 'outline'}
              onClick={() => setTab(t)}
              className="capitalize"
            >
              {t}
            </Button>
          ))}
        </div>
      </div>

      {/* Overview KPIs */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
        {[
          { label: 'Total Patients', value: overview?.totalPatients ?? 0 },
          { label: 'Active Doctors', value: overview?.totalDoctors ?? 0 },
          { label: 'Today Bookings', value: overview?.todayAppointments ?? 0 },
          { label: 'Today Completed', value: overview?.todayCompleted ?? 0 },
          { label: 'Total Revenue', value: `₹${overview?.totalRevenue ?? 0}` },
          { label: 'Pending Follow-ups', value: overview?.pendingFollowUps ?? 0 },
        ].map((k) => (
          <Card key={k.label} className="p-4">
            <p className="text-xs text-slate-500">{k.label}</p>
            <p className="mt-1 text-xl font-bold text-[#0F172A]">{k.value}</p>
          </Card>
        ))}
      </div>

      {tab === 'analytics' && (
        <div className="space-y-6">
          <Card className="p-4 flex flex-wrap items-center justify-between gap-4">
            <div className="flex flex-wrap items-center gap-3">
              <Label className="mb-0">From</Label>
              <Input
                type="date"
                className="w-40"
                value={fromDate}
                onChange={(e) => setFromDate(e.target.value)}
              />
              <Label className="mb-0">To</Label>
              <Input
                type="date"
                className="w-40"
                value={toDate}
                onChange={(e) => setToDate(e.target.value)}
              />
            </div>

            <a
              href={`${API_BASE_URL}/admin/analytics?from=${fromDate}&to=${toDate}&export=excel`}
              target="_blank"
              rel="noreferrer"
            >
              <Button variant="outline" size="sm">
                <FileSpreadsheet className="h-4 w-4 text-[#0F766E]" />
                Export Excel
                <Download className="h-3.5 w-3.5" />
              </Button>
            </a>
          </Card>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <Card className="p-6">
              <h2 className="text-base font-bold text-[#0F172A] mb-4">
                Daily Appointments Trend
              </h2>
              <div className="h-64">
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={analytics?.dailyTrend || []}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                    <XAxis dataKey="date" tick={{ fontSize: 11 }} />
                    <YAxis tick={{ fontSize: 11 }} />
                    <Tooltip />
                    <Line type="monotone" dataKey="total" stroke="#0F766E" strokeWidth={2} />
                    <Line type="monotone" dataKey="completed" stroke="#2563EB" strokeWidth={2} />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            </Card>

            <Card className="p-6">
              <h2 className="text-base font-bold text-[#0F172A] mb-4">
                Doctor-Wise Consultations
              </h2>
              <div className="h-64">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={analytics?.doctorBreakdown || []}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                    <XAxis dataKey="doctorName" tick={{ fontSize: 11 }} />
                    <YAxis tick={{ fontSize: 11 }} />
                    <Tooltip />
                    <Bar dataKey="total" fill="#0F766E" radius={[6, 6, 0, 0]} />
                    <Bar dataKey="completed" fill="#2563EB" radius={[6, 6, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </Card>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
            <Card className="p-4">
              <p className="text-xs text-slate-500">New vs Returning</p>
              <p className="text-lg font-bold">
                {analytics?.summary.newPatients ?? 0} / {analytics?.summary.returningPatients ?? 0}
              </p>
            </Card>
            <Card className="p-4">
              <p className="text-xs text-slate-500">Avg Consultation</p>
              <p className="text-lg font-bold">
                {analytics?.summary.averageConsultationMinutes ?? 10} min
              </p>
            </Card>
            <Card className="p-4">
              <p className="text-xs text-slate-500">Cancellation Rate</p>
              <p className="text-lg font-bold">{analytics?.summary.cancellationRate ?? 0}%</p>
            </Card>
            <Card className="p-4">
              <p className="text-xs text-slate-500">Follow-up Completion</p>
              <p className="text-lg font-bold">
                {analytics?.summary.followUpCompletionRate ?? 0}%
              </p>
            </Card>
          </div>
        </div>
      )}

      {tab === 'doctors' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <Card className="p-6 lg:col-span-5">
            <h2 className="text-base font-bold text-[#0F172A] mb-4 flex items-center gap-2">
              <Plus className="h-4 w-4 text-[#0F766E]" /> Add New Doctor
            </h2>
            <form onSubmit={handleCreateDoctor} className="space-y-3">
              <Input placeholder="Full Name (e.g. Dr. R. Verma)" value={docName} onChange={(e) => setDocName(e.target.value)} required />
              <Input type="email" placeholder="Email" value={docEmail} onChange={(e) => setDocEmail(e.target.value)} required />
              <Input type="password" placeholder="Password" value={docPass} onChange={(e) => setDocPass(e.target.value)} required />
              <Input placeholder="Specialization" value={docSpec} onChange={(e) => setDocSpec(e.target.value)} required />
              <Input placeholder="Qualification" value={docQual} onChange={(e) => setDocQual(e.target.value)} required />
              <Input placeholder="Medical Reg. Number" value={docReg} onChange={(e) => setDocReg(e.target.value)} required />
              <div className="grid grid-cols-2 gap-3">
                <Input placeholder="Token Prefix (D)" value={docPrefix} onChange={(e) => setDocPrefix(e.target.value)} maxLength={2} required />
                <Input type="number" placeholder="Fee (INR)" value={docFee} onChange={(e) => setDocFee(e.target.value)} required />
              </div>
              <Button type="submit" className="w-full">Create Doctor</Button>
            </form>
          </Card>

          <Card className="p-6 lg:col-span-7 overflow-x-auto">
            <h2 className="text-base font-bold text-[#0F172A] mb-4">Clinic Doctors</h2>
            <table className="w-full text-left text-sm">
              <thead className="bg-slate-50 text-xs uppercase text-slate-500 border-b border-slate-200">
                <tr>
                  <th className="px-3 py-2.5">Name</th>
                  <th className="px-3 py-2.5">Prefix</th>
                  <th className="px-3 py-2.5">Fee</th>
                  <th className="px-3 py-2.5">Daily Limit</th>
                  <th className="px-3 py-2.5">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {doctors.map((d) => (
                  <tr key={d._id}>
                    <td className="px-3 py-2.5 font-semibold">{d.name}</td>
                    <td className="px-3 py-2.5">{d.tokenPrefix}</td>
                    <td className="px-3 py-2.5">₹{d.consultationFee}</td>
                    <td className="px-3 py-2.5">{d.dailyTokenLimit}</td>
                    <td className="px-3 py-2.5">
                      <Badge variant={d.isAvailableToday ? 'success' : 'warning'}>
                        {d.isAvailableToday ? 'Available' : 'Away'}
                      </Badge>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </Card>
        </div>
      )}

      {tab === 'staff' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <Card className="p-6 lg:col-span-5">
            <h2 className="text-base font-bold text-[#0F172A] mb-4 flex items-center gap-2">
              <Users className="h-4 w-4 text-[#0F766E]" /> Add Receptionist
            </h2>
            <form onSubmit={handleCreateReceptionist} className="space-y-3">
              <Input placeholder="Full Name" value={recName} onChange={(e) => setRecName(e.target.value)} required />
              <Input type="email" placeholder="Email" value={recEmail} onChange={(e) => setRecEmail(e.target.value)} required />
              <Input type="password" placeholder="Password" value={recPass} onChange={(e) => setRecPass(e.target.value)} required />
              <Button type="submit" className="w-full">Create Receptionist</Button>
            </form>
          </Card>

          <Card className="p-6 lg:col-span-7 overflow-x-auto">
            <h2 className="text-base font-bold text-[#0F172A] mb-4">Staff Directory</h2>
            <table className="w-full text-left text-sm">
              <thead className="bg-slate-50 text-xs uppercase text-slate-500 border-b border-slate-200">
                <tr>
                  <th className="px-3 py-2.5">Code</th>
                  <th className="px-3 py-2.5">Name</th>
                  <th className="px-3 py-2.5">Role</th>
                  <th className="px-3 py-2.5">Department</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {staff.map((s) => (
                  <tr key={s._id}>
                    <td className="px-3 py-2.5 font-mono text-xs">{s.staffCode}</td>
                    <td className="px-3 py-2.5 font-semibold">{s.name}</td>
                    <td className="px-3 py-2.5 capitalize">{s.roleTitle.replace('_', ' ')}</td>
                    <td className="px-3 py-2.5">{s.department}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </Card>
        </div>
      )}

      {tab === 'notifications' && (
        <Card className="p-6 overflow-x-auto">
          <h2 className="text-base font-bold text-[#0F172A] mb-4 flex items-center gap-2">
            <SettingsIcon className="h-4 w-4 text-[#0F766E]" /> WhatsApp Notification Logs
          </h2>
          <table className="w-full text-left text-sm">
            <thead className="bg-slate-50 text-xs uppercase text-slate-500 border-b border-slate-200">
              <tr>
                <th className="px-3 py-2.5">Event</th>
                <th className="px-3 py-2.5">Recipient</th>
                <th className="px-3 py-2.5">Status</th>
                <th className="px-3 py-2.5">Mode</th>
                <th className="px-3 py-2.5">Time</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {notifications.map((n) => (
                <tr key={n._id}>
                  <td className="px-3 py-2.5 capitalize">{n.eventType.replace(/_/g, ' ')}</td>
                  <td className="px-3 py-2.5">{n.recipientPhone}</td>
                  <td className="px-3 py-2.5">
                    <Badge variant={n.status === 'delivered' ? 'success' : n.status === 'failed' ? 'danger' : 'warning'}>
                      {n.status}
                    </Badge>
                  </td>
                  <td className="px-3 py-2.5 text-xs">{n.isSimulated ? 'Simulator' : 'Cloud API'}</td>
                  <td className="px-3 py-2.5 text-xs text-slate-500">
                    {new Date(n.createdAt).toLocaleString()}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </Card>
      )}

      {tab === 'audit' && (
        <Card className="p-6 overflow-x-auto">
          <h2 className="text-base font-bold text-[#0F172A] mb-4 flex items-center gap-2">
            <Shield className="h-4 w-4 text-[#2563EB]" /> Security Audit Logs
          </h2>
          <table className="w-full text-left text-sm">
            <thead className="bg-slate-50 text-xs uppercase text-slate-500 border-b border-slate-200">
              <tr>
                <th className="px-3 py-2.5">Action</th>
                <th className="px-3 py-2.5">Resource</th>
                <th className="px-3 py-2.5">Actor Role</th>
                <th className="px-3 py-2.5">Timestamp</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {auditLogs.map((log) => (
                <tr key={log._id}>
                  <td className="px-3 py-2.5 font-mono text-xs font-semibold">{log.action}</td>
                  <td className="px-3 py-2.5">{log.resourceType}</td>
                  <td className="px-3 py-2.5 capitalize">{log.actorRole}</td>
                  <td className="px-3 py-2.5 text-xs text-slate-500">
                    {new Date(log.createdAt).toLocaleString()}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </Card>
      )}
    </div>
  );
}
