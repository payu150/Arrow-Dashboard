import { Card, CardContent } from '../../components/ui/card';
import { Badge } from '../../components/ui/badge';
import {
  Users,
  UserCheck,
  UserX,
  AlertTriangle,
  Database,
  Calendar,
  ClipboardList,
  BarChart3,
  Bell,
} from 'lucide-react';
import { useNavigate } from 'react-router';
import { useAuth } from '../../context/AuthContext';
import { useEmsData } from '../../context/EmsDataContext';
import { todayISO, yesterdayISO } from '../../lib/dates';

const metricStyles = {
  default: 'bg-blue-50 text-blue-600',
  warning: 'bg-orange-50 text-orange-600',
};

function MetricCard({
  label,
  value,
  icon: Icon,
  tone = 'default',
}: {
  label: string;
  value: number;
  icon: typeof Users;
  tone?: keyof typeof metricStyles;
}) {
  return (
    <div className="rounded-lg border border-slate-200 bg-white p-5 shadow-sm transition hover:border-slate-300 hover:shadow-md">
      <div className="flex items-start justify-between gap-4">
        <div className="flex items-center gap-4">
          <div className={'flex h-14 w-14 items-center justify-center rounded-xl ' + metricStyles[tone]}>
            <Icon className="h-7 w-7" strokeWidth={2.2} />
          </div>
          <div>
            <p className="text-sm font-semibold text-slate-600">{label}</p>
            <p className="mt-2 text-3xl font-semibold leading-none text-slate-950">{value}</p>
          </div>
        </div>
      </div>
    </div>
  );
}

export default function AdminDashboard() {
  const today = todayISO();
  const eodDate = yesterdayISO();
  const { user } = useAuth();
  const { employees, attendance, eodEntries, taskAssignments, isLoading, error } = useEmsData();
  const navigate = useNavigate();
  const firstName = user?.name?.split(' ')[0] || 'Admin';
  const activeEmployees = employees.filter(e => e.status === 'Active');
  const totalEmployees = activeEmployees.length;
  const todayAttendance = attendance.filter(a => a.date === today);
  const presentEmployees = todayAttendance.filter(a => a.status === 'Present').length;
  const absentEmployees = todayAttendance.filter(a => a.status === 'Absent' || a.status === 'On Leave').length;

  const expectedEODEmployees = activeEmployees.filter((employee) => {
    if ((employee.role || '').toLowerCase() === 'admin') return false;
    const record = attendance.find(item => item.employeeId === employee.id && item.date === eodDate);
    if (!record) return false;
    if (record.status === 'Absent' || record.status === 'On Leave') return false;

    const hasAssignmentForDate = taskAssignments.some((assignment) => {
      if (assignment.employeeId !== employee.id) return false;
      if (assignment.status !== 'Active') return false;
      return assignment.startDate <= eodDate && assignment.endDate >= eodDate;
    });

    return hasAssignmentForDate;
  });
  const submittedEOD = eodEntries.filter(entry => entry.date === eodDate);
  const missingEODEmployees = expectedEODEmployees.filter(
    employee => !submittedEOD.some(entry => entry.employeeId === employee.id),
  );
  const pendingEOD = missingEODEmployees.length;

  const quickActions = [
    { label: 'Team & Tasks', description: 'Manage teams and their tasks', icon: Database, href: '/master-data' },
    { label: 'Attendance', description: 'View and manage attendance', icon: Calendar, href: '/attendance' },
    { label: 'Assign Tasks', description: 'Assign tasks to employees', icon: ClipboardList, href: '/task-assignment' },
    { label: 'Performance Report', description: 'View performance analytics', icon: BarChart3, href: '/performance-report' },
  ];

  return (
    <div className="space-y-5">
      <section className="flex items-center justify-between rounded-lg border border-slate-200 bg-white px-6 py-5 shadow-sm">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-slate-950">Welcome back, {firstName}!</h1>
          <p className="mt-2 text-sm text-slate-600">Here&apos;s what&apos;s happening in your workspace today.</p>
        </div>
        <div className="flex items-center gap-2 text-sm font-medium text-slate-600">
          <Calendar className="h-4 w-4" />
          {new Date(today).toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' })}
        </div>
      </section>

      {error && (
        <Card className="border-rose-200 bg-rose-50">
          <CardContent className="pt-6">
            <p className="text-sm text-rose-700">{error}</p>
          </CardContent>
        </Card>
      )}

      {isLoading && (
        <Card>
          <CardContent className="pt-6">
            <p className="text-sm text-slate-600">Loading dashboard data...</p>
          </CardContent>
        </Card>
      )}

      <section className="grid grid-cols-1 gap-5 md:grid-cols-2 xl:grid-cols-4">
        <MetricCard label="Total Employees" value={totalEmployees} icon={Users} />
        <MetricCard label="Present" value={presentEmployees} icon={UserCheck} />
        <MetricCard label="Absent" value={absentEmployees} icon={UserX} />
        <MetricCard label="Pending EOD" value={pendingEOD} icon={AlertTriangle} tone="warning" />
      </section>

      <section className="rounded-lg border border-slate-200 bg-white p-6 shadow-sm">
        <h2 className="text-base font-semibold text-slate-950">Quick Actions</h2>
        <div className="mt-5 grid grid-cols-1 gap-5 lg:grid-cols-2">
          {quickActions.map((action) => {
            const Icon = action.icon;
            return (
              <button
                key={action.label}
                onClick={() => navigate(action.href)}
                className="group flex min-h-24 items-center justify-between rounded-lg border border-slate-200 bg-white px-5 py-4 text-left transition hover:border-blue-200 hover:bg-blue-50/30 hover:shadow-sm"
              >
                <div className="flex items-center gap-4">
                  <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-blue-50 text-blue-600">
                    <Icon className="h-7 w-7" strokeWidth={2.2} />
                  </div>
                  <div>
                    <p className="text-base font-semibold text-slate-950">{action.label}</p>
                    <p className="mt-1 text-sm text-slate-600">{action.description}</p>
                  </div>
                </div>
              </button>
            );
          })}
        </div>
      </section>

      {pendingEOD > 0 && (
        <section className="rounded-lg border border-orange-200 bg-orange-50/60 p-5 shadow-sm">
          <div className="flex items-center justify-between gap-5">
            <div className="flex items-start gap-4">
              <div className="flex h-12 w-12 flex-shrink-0 items-center justify-center rounded-xl bg-orange-100 text-orange-600">
                <Bell className="h-6 w-6" />
              </div>
              <div>
                <h3 className="text-base font-semibold text-slate-950">Pending EOD Reports</h3>
                <p className="mt-2 text-sm text-slate-700">
                  {pendingEOD} {pendingEOD === 1 ? 'employee has' : 'employees have'} not filled EOD for {eodDate}
                </p>
                <div className="mt-3 flex flex-wrap gap-2">
                  {missingEODEmployees.map(employee => (
                    <Badge key={employee.id} variant="warning" className="border border-orange-200 bg-white text-orange-700">
                      {employee.name}
                    </Badge>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </section>
      )}
    </div>
  );
}
