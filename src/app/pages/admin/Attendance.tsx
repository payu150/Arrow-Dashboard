import { ChangeEvent, useMemo, useRef, useState } from 'react';
import { Card, CardContent } from '../../components/ui/card';
import { Badge } from '../../components/ui/badge';
import { Button } from '../../components/ui/button';
import { DataTable, Column } from '../../components/admin/DataTable';
import { StatsCard } from '../../components/admin/StatsCard';
import { Modal } from '../../components/ui/Modal';
import { Select } from '../../components/ui/select';
import { UserCheck, UserX, Clock, Calendar, Download, Upload, Users, UserCog } from 'lucide-react';
import { Attendance as AttendanceType } from '../../data/mockData';
import { useEmsData } from '../../context/EmsDataContext';
import { todayISO } from '../../lib/dates';
import { toast } from 'sonner';

type AttendanceStatus = AttendanceType['status'];
type DisplayStatus = AttendanceStatus | 'Holiday';

interface AttendanceRecord extends Omit<AttendanceType, 'status'> {
  status: AttendanceStatus;
  displayStatus: DisplayStatus;
  employeeName: string;
  employeeCode: string;
  isDerived: boolean;
}

const statusOptions: { value: AttendanceStatus; label: string }[] = [
  { value: 'Present', label: 'Present' },
  { value: 'Absent', label: 'Absent' },
  { value: 'Half Day', label: 'Half Day' },
  { value: 'On Leave', label: 'On Leave' },
  { value: 'Not Marked', label: 'Not Marked' },
];

function isFixedOffDay(dateStr: string): boolean {
  const date = new Date(dateStr + 'T00:00:00');
  const dayOfWeek = date.getDay();
  if (dayOfWeek === 0) return true;
  if (dayOfWeek !== 6) return false;
  return Math.ceil(date.getDate() / 7) === 2 || Math.ceil(date.getDate() / 7) === 4;
}

function toLocalDateString(date: Date) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return year + '-' + month + '-' + day;
}

function dateRange(startDate: string, endDate: string) {
  if (!startDate || !endDate || startDate > endDate) return [];
  const dates: string[] = [];
  const start = new Date(startDate + 'T00:00:00');
  const end = new Date(endDate + 'T00:00:00');
  for (let date = new Date(start); date <= end; date.setDate(date.getDate() + 1)) {
    dates.push(toLocalDateString(date));
  }
  return dates;
}

function formatDateHeader(date: string) {
  return new Date(date + 'T00:00:00').toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
}

function displayAttendanceStatus(record: Pick<AttendanceRecord, 'displayStatus' | 'halfDayType'>) {
  if (record.displayStatus === 'Holiday') return 'Holiday';
  if (record.displayStatus === 'Half Day') {
    return record.halfDayType === 'Second Half' ? 'Half-Day (Second)' : 'Half-Day (First)';
  }
  if (record.displayStatus === 'On Leave') return 'Absent';
  return record.displayStatus;
}

function parseImportedStatus(value: string): { status: AttendanceStatus; halfDayType?: 'First Half' | 'Second Half' } | null {
  const normalized = value.trim().toLowerCase();
  if (!normalized) return null;
  if (normalized === 'present') return { status: 'Present' };
  if (normalized === 'absent' || normalized === 'leave' || normalized === 'on leave') return { status: 'Absent' };
  if (normalized === 'holiday') return { status: 'On Leave' };
  if (normalized === 'not marked') return { status: 'Not Marked' };
  if (normalized === 'half-day (first)' || normalized === 'half day (first)' || normalized === 'half day first') {
    return { status: 'Half Day', halfDayType: 'First Half' };
  }
  if (normalized === 'half-day (second)' || normalized === 'half day (second)' || normalized === 'half day second') {
    return { status: 'Half Day', halfDayType: 'Second Half' };
  }
  return null;
}

function splitDelimitedLine(line: string, delimiter: string) {
  const cells: string[] = [];
  let current = '';
  let inQuotes = false;

  for (let index = 0; index < line.length; index += 1) {
    const char = line[index];
    const next = line[index + 1];
    if (char === '"' && inQuotes && next === '"') {
      current += '"';
      index += 1;
    } else if (char === '"') {
      inQuotes = !inQuotes;
    } else if (char === delimiter && !inQuotes) {
      cells.push(current.trim());
      current = '';
    } else {
      current += char;
    }
  }

  cells.push(current.trim());
  return cells;
}

function parseDateHeader(value: string) {
  const trimmed = value.trim();
  const isoMatch = /^(\d{4})-(\d{2})-(\d{2})$/.exec(trimmed);
  if (isoMatch) return trimmed;

  const parsed = new Date(trimmed);
  return Number.isNaN(parsed.getTime()) ? '' : toLocalDateString(parsed);
}

function escapeExcelCell(value: string | number) {
  const text = String(value ?? '');
  return /[\"\t\n]/.test(text) ? '"' + text.replace(/"/g, '""') + '"' : text;
}

export default function Attendance() {
  const today = todayISO();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const { employees, attendance: attendanceData, isLoading, error, upsertAttendance } = useEmsData();

  const [selectedDate, setSelectedDate] = useState(today);
  const [startDate, setStartDate] = useState(today);
  const [endDate, setEndDate] = useState(today);
  const [statusFilter, setStatusFilter] = useState('');
  const [employeeFilter, setEmployeeFilter] = useState('');
  const [showResults, setShowResults] = useState(false);

  const [isMarkAllPresentModalOpen, setIsMarkAllPresentModalOpen] = useState(false);
  const [isMarkAbsentModalOpen, setIsMarkAbsentModalOpen] = useState(false);
  const [isMarkHalfDayModalOpen, setIsMarkHalfDayModalOpen] = useState(false);
  const [isMarkAttendanceModalOpen, setIsMarkAttendanceModalOpen] = useState(false);
  const [isMarkHolidayModalOpen, setIsMarkHolidayModalOpen] = useState(false);
  const [holidayDate, setHolidayDate] = useState(today);

  const [selectedEmployees, setSelectedEmployees] = useState<string[]>([]);
  const [halfDayType, setHalfDayType] = useState<'First Half' | 'Second Half'>('First Half');
  const [bulkStatus, setBulkStatus] = useState<AttendanceStatus>('Present');
  const [bulkDate, setBulkDate] = useState(today);

  const activeEmployees = useMemo(() => employees.filter(employee => employee.status === 'Active'), [employees]);

  const markedHolidayDates = useMemo(() => {
    const dates = new Set<string>();
    const attendanceDates = Array.from(new Set(attendanceData.map(record => record.date)));

    attendanceDates.forEach((date) => {
      if (isFixedOffDay(date)) {
        dates.add(date);
        return;
      }

      if (activeEmployees.length === 0) return;
      const recordsForDate = attendanceData.filter(record => record.date === date);
      const allEmployeesOnLeave = activeEmployees.every(employee =>
        recordsForDate.some(record => record.employeeId === employee.id && record.status === 'On Leave'),
      );
      if (allEmployeesOnLeave) dates.add(date);
    });

    return dates;
  }, [activeEmployees, attendanceData]);

  const buildRecord = (employee: typeof activeEmployees[number], date: string): AttendanceRecord => {
    const existing = attendanceData.find(record => record.employeeId === employee.id && record.date === date);
    const isHoliday = isFixedOffDay(date) || markedHolidayDates.has(date);

    return {
      id: existing?.id || employee.id + '-' + date,
      employeeId: employee.id,
      employeeName: employee.name,
      employeeCode: employee.employeeCode,
      date,
      status: existing?.status || (isHoliday ? 'On Leave' : 'Not Marked'),
      displayStatus: isHoliday ? 'Holiday' : existing?.status || 'Not Marked',
      halfDayType: existing?.halfDayType,
      isDerived: !existing,
    };
  };

  const selectedDateRecords = activeEmployees.map(employee => buildRecord(employee, selectedDate));
  const presentCount = selectedDateRecords.filter(record => record.displayStatus === 'Present').length;
  const absentCount = selectedDateRecords.filter(record => record.displayStatus === 'Absent' || record.displayStatus === 'On Leave').length;
  const halfDayCount = selectedDateRecords.filter(record => record.displayStatus === 'Half Day').length;
  const holidayCount = selectedDateRecords.filter(record => record.displayStatus === 'Holiday').length;
  const notMarkedCount = selectedDateRecords.filter(record => record.displayStatus === 'Not Marked').length;
  const attendanceRate = activeEmployees.length > 0 ? Math.round((presentCount / activeEmployees.length) * 100) : 0;

  const attendanceRecords = useMemo(() => {
    if (!showResults) return [];
    const dates = dateRange(startDate, endDate);
    let records = dates.flatMap(date => activeEmployees.map(employee => buildRecord(employee, date)));

    if (employeeFilter && employeeFilter !== 'all') {
      records = records.filter(record => record.employeeId === employeeFilter);
    }

    if (statusFilter) {
      if (statusFilter === 'Absent') {
        records = records.filter(record => record.displayStatus === 'Absent' || record.displayStatus === 'On Leave');
      } else {
        records = records.filter(record => record.displayStatus === statusFilter);
      }
    }

    return records;
  }, [activeEmployees, attendanceData, employeeFilter, endDate, markedHolidayDates, showResults, startDate, statusFilter]);

  const columns: Column<AttendanceRecord>[] = [
    { key: 'employeeName', label: 'Employee Name', sortable: true },
    {
      key: 'date',
      label: 'Date',
      sortable: true,
      render: record => formatDateHeader(record.date),
    },
    {
      key: 'status',
      label: 'Attendance Status',
      sortable: true,
      render: (record) => {
        const variants = {
          Present: 'success' as const,
          Absent: 'error' as const,
          'Half Day': 'warning' as const,
          'On Leave': 'error' as const,
          'Not Marked': 'default' as const,
          Holiday: 'info' as const,
        };
        return <Badge variant={variants[record.displayStatus]}>{displayAttendanceStatus(record)}</Badge>;
      },
    },
  ];

  const ensureWorkingDate = (date: string) => {
    if (isFixedOffDay(date) || markedHolidayDates.has(date)) {
      toast.error('This date is marked as a holiday/off day. Attendance cannot be marked as a working day.');
      return false;
    }
    return true;
  };

  const handleMarkAllPresent = async () => {
    if (!ensureWorkingDate(selectedDate)) return;
    try {
      await upsertAttendance(activeEmployees.map(employee => ({ employeeId: employee.id, date: selectedDate, status: 'Present' as const })));
      setIsMarkAllPresentModalOpen(false);
      toast.success('All active employees marked present.');
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Unable to update attendance.');
    }
  };

  const handleMarkAbsent = async () => {
    if (!ensureWorkingDate(selectedDate)) return;
    try {
      await upsertAttendance(activeEmployees.map(employee => ({
        employeeId: employee.id,
        date: selectedDate,
        status: selectedEmployees.includes(employee.id) ? bulkStatus : 'Present',
      })));
      setIsMarkAbsentModalOpen(false);
      setSelectedEmployees([]);
      toast.success('Attendance updated.');
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Unable to update attendance.');
    }
  };

  const handleMarkHalfDay = async () => {
    if (!ensureWorkingDate(selectedDate)) return;
    try {
      await upsertAttendance(selectedEmployees.map(employeeId => ({
        employeeId,
        date: selectedDate,
        status: 'Half Day' as const,
        halfDayType,
      })));
      setIsMarkHalfDayModalOpen(false);
      setSelectedEmployees([]);
      toast.success('Half day attendance updated.');
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Unable to update attendance.');
    }
  };

  const handleMarkAttendance = async () => {
    if ((bulkStatus === 'Present' || bulkStatus === 'Half Day') && !ensureWorkingDate(bulkDate)) return;
    try {
      await upsertAttendance(selectedEmployees.map(employeeId => ({
        employeeId,
        date: bulkDate,
        status: bulkStatus,
        ...(bulkStatus === 'Half Day' ? { halfDayType } : {}),
      })));
      setIsMarkAttendanceModalOpen(false);
      setSelectedEmployees([]);
      toast.success('Attendance updated.');
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Unable to update attendance.');
    }
  };

  const handleMarkHoliday = async () => {
    try {
      await upsertAttendance(activeEmployees.map(employee => ({
        employeeId: employee.id,
        date: holidayDate,
        status: 'On Leave' as const,
      })));
      setSelectedDate(holidayDate);
      setIsMarkHolidayModalOpen(false);
      toast.success('Holiday marked and saved for all active employees.');
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Unable to mark holiday.');
    }
  };

  const handleApplyFilters = () => {
    if (!startDate || !endDate) {
      toast.error('Select both start and end dates before generating the report.');
      return;
    }
    if (startDate > endDate) {
      toast.error('Start date must be before or equal to end date.');
      return;
    }
    setShowResults(true);
  };

  const handleExport = () => {
    if (!showResults || attendanceRecords.length === 0) {
      toast.error('No data to export. Please apply filters first.');
      return;
    }

    const dates = dateRange(startDate, endDate);
    const employeesForExport = employeeFilter && employeeFilter !== 'all'
      ? activeEmployees.filter(employee => employee.id === employeeFilter)
      : activeEmployees;

    const headers = ['Employee Name', ...dates.map(formatDateHeader)];
    const rows = employeesForExport.map(employee => [
      employee.name,
      ...dates.map((date) => {
        const record = attendanceRecords.find(item => item.employeeId === employee.id && item.date === date)
          || buildRecord(employee, date);
        return displayAttendanceStatus(record);
      }),
    ]);

    const content = [headers, ...rows]
      .map(row => row.map(escapeExcelCell).join('\t'))
      .join('\n');

    const blob = new Blob([content], { type: 'application/vnd.ms-excel;charset=utf-8;' });
    const url = window.URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'attendance-report-' + startDate + '-to-' + endDate + '.xls';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    window.URL.revokeObjectURL(url);
    toast.success('Attendance export downloaded.');
  };

  const handleImport = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    try {
      const text = await file.text();
      const lines = text.split('\n').map(line => line.replace(/\r$/, '')).filter(line => line.trim());
      if (lines.length < 2) throw new Error('Import file must include headers and at least one employee row.');

      const delimiter = lines[0].includes('\t') ? '\t' : ',';
      const headers = splitDelimitedLine(lines[0], delimiter);
      if (headers[0]?.trim().toLowerCase() !== 'employee name') {
        throw new Error('First header must be Employee Name.');
      }

      const dates = headers.slice(1).map(parseDateHeader);
      if (dates.some(date => !date)) throw new Error('All date headers must be valid dates.');

      const records: Omit<AttendanceType, 'id'>[] = [];
      lines.slice(1).forEach((line) => {
        const cells = splitDelimitedLine(line, delimiter);
        const employeeName = cells[0]?.trim().toLowerCase();
        if (!employeeName) return;

        const employee = activeEmployees.find(item => item.name.trim().toLowerCase() === employeeName);
        if (!employee) throw new Error('Employee not found in import: ' + cells[0]);

        dates.forEach((date, index) => {
          const parsedStatus = parseImportedStatus(cells[index + 1] || '');
          if (!parsedStatus) return;
          records.push({
            employeeId: employee.id,
            date,
            status: parsedStatus.status,
            ...(parsedStatus.status === 'Half Day' ? { halfDayType: parsedStatus.halfDayType || 'First Half' } : {}),
          });
        });
      });

      if (records.length === 0) throw new Error('No valid attendance records found in the import file.');
      await upsertAttendance(records);
      setShowResults(true);
      toast.success(records.length + ' attendance records imported and saved.');
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Unable to import attendance.');
    } finally {
      event.target.value = '';
    }
  };

  const toggleEmployeeSelection = (employeeId: string) => {
    setSelectedEmployees(previous =>
      previous.includes(employeeId) ? previous.filter(id => id !== employeeId) : [...previous, employeeId],
    );
  };

  const toggleSelectAll = () => {
    setSelectedEmployees(previous => previous.length === activeEmployees.length ? [] : activeEmployees.map(employee => employee.id));
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-gray-900 mb-1">Attendance Management</h1>
          <p className="text-sm text-gray-600">Admin controlled attendance, holidays, reporting, and Excel import/export</p>
        </div>
      </div>

      {error && <Card className="border-red-200 bg-red-50"><CardContent className="pt-6"><p className="text-sm text-red-700">{error}</p></CardContent></Card>}
      {isLoading && <Card><CardContent className="pt-6"><p className="text-sm text-gray-600">Loading attendance data...</p></CardContent></Card>}

      <Card>
        <CardContent className="pt-6">
          <div className="flex flex-wrap items-center gap-4">
            <label className="text-sm text-gray-700">View statistics for:</label>
            <input
              type="date"
              value={selectedDate}
              onChange={(event) => setSelectedDate(event.target.value)}
              className="px-3 py-2 bg-gray-50 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-200 focus:border-blue-400"
            />
            {(isFixedOffDay(selectedDate) || markedHolidayDates.has(selectedDate)) && (
              <Badge variant="info">Holiday / Off Day</Badge>
            )}
          </div>
        </CardContent>
      </Card>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-6">
        <StatsCard label="Present" value={presentCount} icon={UserCheck} color="green" subtitle={attendanceRate + '% rate'} />
        <StatsCard label="Absent" value={absentCount} icon={UserX} color="red" subtitle="Includes leave" />
        <StatsCard label="Half Day" value={halfDayCount} icon={Clock} color="yellow" />
        <StatsCard label="Holiday" value={holidayCount} icon={Calendar} color="blue" />
        <StatsCard label="Not Marked" value={notMarkedCount} icon={Users} color="gray" />
      </div>

      <Card>
        <CardContent className="pt-6">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-6 gap-4">
            <Button onClick={() => setIsMarkAllPresentModalOpen(true)} className="flex items-center justify-center gap-2"><UserCheck className="w-4 h-4" />Mark All Present</Button>
            <Button onClick={() => { setSelectedEmployees([]); setBulkStatus('Absent'); setIsMarkAbsentModalOpen(true); }} variant="secondary" className="flex items-center justify-center gap-2"><UserX className="w-4 h-4" />Mark Absent</Button>
            <Button onClick={() => { setSelectedEmployees([]); setHalfDayType('First Half'); setIsMarkHalfDayModalOpen(true); }} variant="secondary" className="flex items-center justify-center gap-2"><Clock className="w-4 h-4" />Mark Half Day</Button>
            <Button onClick={() => { setHolidayDate(today); setIsMarkHolidayModalOpen(true); }} className="flex items-center justify-center gap-2 bg-red-600 hover:bg-red-700"><Calendar className="w-4 h-4" />Mark Holiday</Button>
            <Button onClick={() => { setSelectedEmployees([]); setBulkStatus('Present'); setBulkDate(today); setIsMarkAttendanceModalOpen(true); }} variant="secondary" className="flex items-center justify-center gap-2"><UserCog className="w-4 h-4" />Mark Attendance</Button>
            <Button onClick={() => fileInputRef.current?.click()} variant="secondary" className="flex items-center justify-center gap-2"><Upload className="w-4 h-4" />Import Excel</Button>
            <input ref={fileInputRef} type="file" accept=".csv,.tsv,.txt,.xls" onChange={handleImport} className="hidden" />
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardContent className="pt-6">
          <h3 className="text-gray-900 mb-4">Filter & Reporting</h3>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 mb-4">
            <div>
              <label className="block text-sm text-gray-700 mb-1.5">Start Date</label>
              <input type="date" value={startDate} onChange={(event) => setStartDate(event.target.value)} className="w-full px-3 py-2 bg-gray-50 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-200 focus:border-blue-400" />
            </div>
            <div>
              <label className="block text-sm text-gray-700 mb-1.5">End Date</label>
              <input type="date" value={endDate} onChange={(event) => setEndDate(event.target.value)} className="w-full px-3 py-2 bg-gray-50 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-200 focus:border-blue-400" />
            </div>
            <Select
              label="Status"
              value={statusFilter}
              onChange={(event) => setStatusFilter(event.target.value)}
              options={[{ value: '', label: 'All Statuses' }, { value: 'Present', label: 'Present' }, { value: 'Absent', label: 'Absent' }, { value: 'Half Day', label: 'Half Day' }, { value: 'Holiday', label: 'Holiday' }, { value: 'Not Marked', label: 'Not Marked' }]}
            />
            <Select
              label="Employee"
              value={employeeFilter}
              onChange={(event) => setEmployeeFilter(event.target.value)}
              options={[{ value: '', label: 'All Employees' }, ...activeEmployees.map(employee => ({ value: employee.id, label: employee.name + ' (' + employee.employeeCode + ')' }))]}
            />
          </div>
          <div className="flex flex-wrap gap-3 mt-4">
            <Button onClick={handleApplyFilters}>Apply Filters</Button>
            <Button variant="secondary" onClick={handleExport} className="flex items-center gap-2" disabled={!showResults || attendanceRecords.length === 0}><Download className="w-4 h-4" />Export to Excel</Button>
            <p className="text-sm text-gray-500 flex items-center">Export uses: Employee Name, Date 1, Date 2, Date 3...</p>
          </div>
        </CardContent>
      </Card>

      {showResults && (
        <Card>
          <CardContent className="pt-6">
            <DataTable data={attendanceRecords} columns={columns} searchKeys={['employeeName', 'employeeCode']} searchPlaceholder="Search by employee name or code..." emptyMessage="No attendance records found for selected filters." />
          </CardContent>
        </Card>
      )}

      <Modal isOpen={isMarkAllPresentModalOpen} onClose={() => setIsMarkAllPresentModalOpen(false)} title="Mark All Present">
        <div className="space-y-4">
          <p className="text-gray-700">This will mark all employees as Present for <strong>{formatDateHeader(selectedDate)}</strong>.</p>
          <div className="flex gap-3 pt-4"><Button variant="secondary" onClick={() => setIsMarkAllPresentModalOpen(false)} className="flex-1">Cancel</Button><Button onClick={handleMarkAllPresent} className="flex-1">Confirm</Button></div>
        </div>
      </Modal>

      <Modal isOpen={isMarkAbsentModalOpen} onClose={() => setIsMarkAbsentModalOpen(false)} title="Mark Absent / On Leave">
        <div className="space-y-4">
          <p className="text-gray-700 text-sm">Select employees who are Absent or On Leave for <strong>{formatDateHeader(selectedDate)}</strong>. All other employees will be marked Present.</p>
          <Select label="Status for Selected Employees" value={bulkStatus} onChange={(event) => setBulkStatus(event.target.value as AttendanceStatus)} options={[{ value: 'Absent', label: 'Absent' }, { value: 'On Leave', label: 'On Leave' }]} />
          <EmployeeSelector activeEmployees={activeEmployees} selectedEmployees={selectedEmployees} toggleEmployeeSelection={toggleEmployeeSelection} toggleSelectAll={toggleSelectAll} />
          <div className="flex gap-3 pt-4"><Button variant="secondary" onClick={() => setIsMarkAbsentModalOpen(false)} className="flex-1">Cancel</Button><Button onClick={handleMarkAbsent} className="flex-1" disabled={selectedEmployees.length === 0}>Mark Selected</Button></div>
        </div>
      </Modal>

      <Modal isOpen={isMarkHalfDayModalOpen} onClose={() => setIsMarkHalfDayModalOpen(false)} title="Mark Half Day">
        <div className="space-y-4">
          <p className="text-gray-700 text-sm">Select employees and choose half day type for <strong>{formatDateHeader(selectedDate)}</strong>.</p>
          <Select label="Half Day Type" value={halfDayType} onChange={(event) => setHalfDayType(event.target.value as 'First Half' | 'Second Half')} options={[{ value: 'First Half', label: 'First Half' }, { value: 'Second Half', label: 'Second Half' }]} />
          <EmployeeSelector activeEmployees={activeEmployees} selectedEmployees={selectedEmployees} toggleEmployeeSelection={toggleEmployeeSelection} toggleSelectAll={toggleSelectAll} />
          <div className="flex gap-3 pt-4"><Button variant="secondary" onClick={() => setIsMarkHalfDayModalOpen(false)} className="flex-1">Cancel</Button><Button onClick={handleMarkHalfDay} className="flex-1" disabled={selectedEmployees.length === 0}>Mark as Half Day</Button></div>
        </div>
      </Modal>

      <Modal isOpen={isMarkAttendanceModalOpen} onClose={() => setIsMarkAttendanceModalOpen(false)} title="Mark Attendance">
        <div className="space-y-4">
          <p className="text-gray-700 text-sm">Select employees and assign attendance status for a specific date.</p>
          <div><label className="block text-sm text-gray-700 mb-1.5">Date</label><input type="date" value={bulkDate} onChange={(event) => setBulkDate(event.target.value)} className="w-full px-3 py-2 bg-gray-50 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-200 focus:border-blue-400" /></div>
          <Select label="Status" value={bulkStatus} onChange={(event) => setBulkStatus(event.target.value as AttendanceStatus)} options={statusOptions} />
          {bulkStatus === 'Half Day' && <Select label="Half Day Type" value={halfDayType} onChange={(event) => setHalfDayType(event.target.value as 'First Half' | 'Second Half')} options={[{ value: 'First Half', label: 'First Half' }, { value: 'Second Half', label: 'Second Half' }]} />}
          <EmployeeSelector activeEmployees={activeEmployees} selectedEmployees={selectedEmployees} toggleEmployeeSelection={toggleEmployeeSelection} toggleSelectAll={toggleSelectAll} />
          <div className="flex gap-3 pt-4"><Button variant="secondary" onClick={() => setIsMarkAttendanceModalOpen(false)} className="flex-1">Cancel</Button><Button onClick={handleMarkAttendance} className="flex-1" disabled={selectedEmployees.length === 0}>Mark Attendance</Button></div>
        </div>
      </Modal>

      <Modal isOpen={isMarkHolidayModalOpen} onClose={() => setIsMarkHolidayModalOpen(false)} title="Mark Holiday">
        <div className="space-y-4">
          <p className="text-gray-700 text-sm">This will save all active employees as holiday for the selected date and exclude them from task assignment and EOD expectations.</p>
          <div><label className="block text-sm text-gray-700 mb-1.5">Holiday Date</label><input type="date" value={holidayDate} onChange={(event) => setHolidayDate(event.target.value)} className="w-full px-3 py-2 bg-gray-50 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-200 focus:border-blue-400" /></div>
          {isFixedOffDay(holidayDate) && <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-4"><p className="text-sm text-yellow-800"><strong>Note:</strong> This date is already an automatic off day.</p></div>}
          <div className="flex gap-3 pt-4"><Button variant="secondary" onClick={() => setIsMarkHolidayModalOpen(false)} className="flex-1">Cancel</Button><Button onClick={handleMarkHoliday} className="flex-1">Mark as Holiday</Button></div>
        </div>
      </Modal>
    </div>
  );
}

interface EmployeeSelectorProps {
  activeEmployees: { id: string; name: string; employeeCode: string }[];
  selectedEmployees: string[];
  toggleEmployeeSelection: (employeeId: string) => void;
  toggleSelectAll: () => void;
}

function EmployeeSelector({ activeEmployees, selectedEmployees, toggleEmployeeSelection, toggleSelectAll }: EmployeeSelectorProps) {
  return (
    <div>
      <div className="flex items-center justify-between mb-2">
        <label className="text-sm text-gray-700">Select Employees</label>
        <button onClick={toggleSelectAll} className="text-sm text-blue-600 hover:text-blue-700">
          {selectedEmployees.length === activeEmployees.length ? 'Deselect All' : 'Select All'}
        </button>
      </div>
      <div className="border border-gray-300 rounded-lg p-3 max-h-64 overflow-y-auto">
        {activeEmployees.map(employee => (
          <label key={employee.id} className="flex items-center gap-3 py-2 hover:bg-gray-50 cursor-pointer">
            <input type="checkbox" checked={selectedEmployees.includes(employee.id)} onChange={() => toggleEmployeeSelection(employee.id)} className="w-4 h-4 text-blue-600 rounded" />
            <span className="text-sm text-gray-700">{employee.name} ({employee.employeeCode})</span>
          </label>
        ))}
      </div>
    </div>
  );
}
