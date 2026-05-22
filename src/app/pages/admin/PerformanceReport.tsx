import { useMemo, useRef, useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '../../components/ui/card';
import { Button } from '../../components/ui/button';
import { Modal } from '../../components/ui/Modal';
import { DataTable, Column } from '../../components/admin/DataTable';
import { FilterBar } from '../../components/admin/FilterBar';
import { FileSpreadsheet, XCircle, Upload } from 'lucide-react';
import { toast } from 'sonner';
import { useEmsData } from '../../context/EmsDataContext';
import { isDateInRange, todayISO, yesterdayISO } from '../../lib/dates';
import type { EODEntry, Task, TaskAssignment } from '../../data/mockData';

interface PerformanceRecord {
  date: string;
  employeeId: string;
  employeeName: string;
  attendance: string;
  assignedTasks: string;
  taskCount: number;
  eodCount: number;
  timeLogged: number;
  comments: string;
  achievedPct: number;
}

function pad2(value: number) {
  return String(value).padStart(2, '0');
}

function toLocalISODate(date: Date) {
  const localDate = new Date(date.getTime() - date.getTimezoneOffset() * 60_000);
  return localDate.toISOString().slice(0, 10);
}

function formatDDMMYYYY(dateISO: string) {
  const date = new Date(dateISO + 'T00:00:00');
  return pad2(date.getDate()) + '-' + pad2(date.getMonth() + 1) + '-' + date.getFullYear();
}

function monthLabel(date: Date) {
  const short = date.toLocaleString('en-US', { month: 'short' });
  return short + '-' + String(date.getFullYear()).slice(2);
}

function isFixedOffDay(dateISO: string) {
  const value = new Date(dateISO + 'T00:00:00');
  const dayOfWeek = value.getDay();
  if (dayOfWeek === 0) return true;
  if (dayOfWeek !== 6) return false;
  return Math.ceil(value.getDate() / 7) === 2 || Math.ceil(value.getDate() / 7) === 4;
}

function dayName(dateISO: string) {
  return new Date(dateISO + 'T00:00:00').toLocaleString('en-US', { weekday: 'long' });
}

function xmlEscape(text: unknown) {
  const value = String(text ?? '');
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

type ExcelCell =
  | string
  | number
  | null
  | undefined
  | { t?: 'String' | 'Number'; v?: string | number | null; f?: string };

function sheetXml(name: string, rows: ExcelCell[][]) {
  const rowXml = rows
    .map((row) => {
      const cells = row
        .map((cell) => {
          if (cell && typeof cell === 'object' && !Array.isArray(cell)) {
            const type = cell.t || (typeof cell.v === 'number' ? 'Number' : 'String');
            const value = cell.v == null ? '' : String(cell.v);
            const formula = cell.f ? ` ss:Formula="${xmlEscape(cell.f)}"` : '';
            return `<Cell${formula}><Data ss:Type="${type}">${xmlEscape(value)}</Data></Cell>`;
          }
          const isNumber = typeof cell === 'number' && Number.isFinite(cell);
          const type = isNumber ? 'Number' : 'String';
          const value = cell == null ? '' : String(cell);
          return `<Cell><Data ss:Type="${type}">${xmlEscape(value)}</Data></Cell>`;
        })
        .join('');
      return `<Row>${cells}</Row>`;
    })
    .join('');

  return `
    <Worksheet ss:Name="${xmlEscape(name)}">
      <Table>
        ${rowXml}
      </Table>
    </Worksheet>
  `.trim();
}

function buildWorkbookXml(sheets: { name: string; rows: ExcelCell[][] }[]) {
  const worksheets = sheets.map((sheet) => sheetXml(sheet.name, sheet.rows)).join('\n');
  return `<?xml version="1.0"?>
<?mso-application progid="Excel.Sheet"?>
<Workbook xmlns="urn:schemas-microsoft-com:office:spreadsheet"
 xmlns:o="urn:schemas-microsoft-com:office:office"
 xmlns:x="urn:schemas-microsoft-com:office:excel"
 xmlns:ss="urn:schemas-microsoft-com:office:spreadsheet"
 xmlns:html="http://www.w3.org/TR/REC-html40">
${worksheets}
</Workbook>`;
}

function toNum(value: unknown) {
  const num = typeof value === 'number' ? value : Number(value);
  return Number.isFinite(num) ? num : 0;
}

function round1(value: number) {
  return Math.round(value * 10) / 10;
}

function excelColLabel(columnNumber: number) {
  let num = columnNumber;
  let label = '';
  while (num > 0) {
    const rem = (num - 1) % 26;
    label = String.fromCharCode(65 + rem) + label;
    num = Math.floor((num - 1) / 26);
  }
  return label;
}

function taskTargetValue(value: number | 'N/A' | null | undefined) {
  return value === 'N/A' ? 0 : toNum(value);
}

function safePercentage(done: number, target: number) {
  return target > 0 ? (done / target) * 100 : 0;
}

function hourlyCountFormula() {
  return '=(RC[-2]/8)*RC[-1]';
}

function hourlyTimeFormula() {
  return '=(RC[-1]/8)*RC[-4]';
}

function finalPctFormula() {
  return '=IF(AND(RC[-5]=0,RC[-4]=0,RC[-3]=0,RC[-1]=0),0,ROUND(MAX(IF(RC[-5]=0,0,(RC[-4]/RC[-5])*100),IF(RC[-2]=0,0,(RC[-1]/RC[-2])*100)),1))';
}

function achievedPctFormulaR1C1() {
  return '=IFERROR(ROUND((RC[-21]+RC[-11]+RC[-1])/((IF(RC[-21]=0,0,1))+(IF(RC[-11]=0,0,1))+(IF(RC[-1]=0,0,1))),1),0)';
}

function dailyTargetFormulaR1C1() {
  return '=IF(RC[-32]="Non-Measurable",100,IF(AND(RC[-29]=0,RC[-28]=0,RC[-26]=0,RC[-25]=0),0,IF(IF(RC[-29]=0,0,(RC[-28]/RC[-29])*100)>=IF(RC[-26]=0,0,(RC[-25]/RC[-26])*100),RC[-29],RC[-26])))+IF(RC[-22]="Non-Measurable",100,IF(AND(RC[-19]=0,RC[-18]=0,RC[-16]=0,RC[-15]=0),0,IF(IF(RC[-19]=0,0,(RC[-18]/RC[-19])*100)>=IF(RC[-16]=0,0,(RC[-15]/RC[-16])*100),RC[-19],RC[-16])))+IF(RC[-12]="Non-Measurable",100,IF(AND(RC[-9]=0,RC[-8]=0,RC[-6]=0,RC[-5]=0),0,IF(IF(RC[-9]=0,0,(RC[-8]/RC[-9])*100)>=IF(RC[-6]=0,0,(RC[-5]/RC[-6])*100),RC[-9],RC[-6])))';
}

function dailyDoneFormulaR1C1() {
  return '=IFERROR((RC[-4]/100)*RC[-1],0)';
}

type TaskExportMetric = {
  isAssigned: boolean;
  taskType: 'Measurable' | 'Non-Measurable';
  taskName: string | number;
  countTarget: number;
  timeSpent: number;
  hourlyCountTarget: number;
  countsDone: number;
  timeTarget: number;
  hourlyTimeTarget: number;
  timeDone: number;
  finalPct: number;
  dailyTarget: number;
};

function normalizeTaskType(value: unknown): 'Measurable' | 'Non-Measurable' {
  if (value === 'Non-Measurable') return 'Non-Measurable';
  if (value === 'Measurable') return 'Measurable';
  return 'Measurable';
}

function buildTaskMetric(
  assignment: TaskAssignment | undefined,
  task: Task | undefined,
  entry: EODEntry | undefined,
  isZeroDay: boolean,
): TaskExportMetric {
  if (!assignment) {
    return {
      isAssigned: false,
      taskType: 'Measurable',
      taskName: 0,
      countTarget: 0,
      timeSpent: 0,
      hourlyCountTarget: 0,
      countsDone: 0,
      timeTarget: 0,
      hourlyTimeTarget: 0,
      timeDone: 0,
      finalPct: 0,
      dailyTarget: 0,
    };
  }

  const taskType = normalizeTaskType(assignment.taskType || task?.type);
  const taskName = task?.name || 'Unknown Task';

  if (isZeroDay) {
    return {
      isAssigned: true,
      taskType,
      taskName,
      countTarget: 0,
      timeSpent: 0,
      hourlyCountTarget: 0,
      countsDone: 0,
      timeTarget: 0,
      hourlyTimeTarget: 0,
      timeDone: 0,
      finalPct: 0,
      dailyTarget: 0,
    };
  }

  const timeSpent = toNum(entry?.timeSpent);
  const countsDone = toNum(entry?.count);
  const timeDone = toNum(entry?.timeCount);

  if (taskType === 'Non-Measurable') {
    const countTarget = taskTargetValue(assignment.targetCount ?? task?.targetCount);
    const timeTarget = taskTargetValue(assignment.targetTimeCount ?? task?.targetTimeCount);
    const complexityPct = toNum(assignment.taskWeightage ?? task?.weightage);
    return {
      isAssigned: true,
      taskType,
      taskName,
      countTarget,
      timeSpent,
      hourlyCountTarget: (countTarget / 8) * timeSpent,
      countsDone: 0,
      timeTarget,
      hourlyTimeTarget: (timeTarget / 8) * timeSpent,
      timeDone: 0,
      finalPct: round1(Math.max(0, complexityPct)),
      // Per latest business rule, each Non-Measurable task contributes +100 daily target.
      dailyTarget: 100,
    };
  }

  const countTarget = taskTargetValue(assignment.targetCount ?? task?.targetCount);
  const timeTarget = taskTargetValue(assignment.targetTimeCount ?? task?.targetTimeCount);
  const hourlyCountTarget = (countTarget / 8) * timeSpent;
  const hourlyTimeTarget = (timeTarget / 8) * timeSpent;
  const countPct = safePercentage(countsDone, hourlyCountTarget);
  const timePct = safePercentage(timeDone, hourlyTimeTarget);

  return {
    isAssigned: true,
    taskType,
    taskName,
    countTarget,
    timeSpent,
    hourlyCountTarget,
    countsDone,
    timeTarget,
    hourlyTimeTarget,
    timeDone,
    finalPct: Math.max(countPct, timePct),
    dailyTarget: countPct >= timePct ? hourlyCountTarget : hourlyTimeTarget,
  };
}

function buildDailyAssignmentList(
  employeeId: string,
  date: string,
  assignments: TaskAssignment[],
  eods: EODEntry[],
  tasks: Task[],
) {
  const orderedTaskIds: string[] = [];
  if (eods.length > 0) {
    // When EOD exists for the day, treat EOD task mapping as the source of truth.
    // This ensures corrected task swaps replace old task view instead of adding extras.
    eods.forEach((entry) => {
      if (!orderedTaskIds.includes(entry.taskId)) orderedTaskIds.push(entry.taskId);
    });
  } else {
    assignments.forEach((assignment) => {
      if (!orderedTaskIds.includes(assignment.taskId)) orderedTaskIds.push(assignment.taskId);
    });
  }

  return orderedTaskIds.slice(0, 3).map((taskId) => {
    const existingAssignment = assignments.find((assignment) => assignment.taskId === taskId);
    if (existingAssignment) return existingAssignment;
    const task = tasks.find((item) => item.id === taskId);
    if (!task) return undefined;
    return {
      id: 'synthetic-' + employeeId + '-' + date + '-' + taskId,
      employeeId,
      projectId: task.projectId,
      taskId,
      duration: 'Daily' as const,
      startDate: date,
      endDate: date,
      status: 'Active' as const,
      taskType: task.type,
      taskComplexity: task.complexity,
      taskWeightage: task.weightage,
      targetCount: task.targetCount === 'N/A' ? null : Number(task.targetCount),
      targetTimeCount: task.targetTimeCount === 'N/A' ? null : Number(task.targetTimeCount),
    };
  }).filter((item): item is TaskAssignment => !!item);
}

export default function PerformanceReport() {
  const today = todayISO();
  const yesterday = yesterdayISO();
  const {
    employees: allEmployees,
    projects,
    tasks,
    eodEntries: allEODEntries,
    taskAssignments,
    correctEODEntry,
    attendance: allAttendance,
    isLoading,
    error: dataError,
    importPerformanceData,
  } = useEmsData();
  const importInputRef = useRef<HTMLInputElement>(null);

  // Month-based UI
  const now = new Date();
  const [selectedMonth, setSelectedMonth] = useState(String(now.getMonth() + 1));
  const [selectedYear, setSelectedYear] = useState(String(now.getFullYear()));
  const [employeeFilter, setEmployeeFilter] = useState('');
  const [projectFilter, setProjectFilter] = useState('');
  const [taskFilter, setTaskFilter] = useState('');
  const [showResults, setShowResults] = useState(true);
  const [error, setError] = useState('');
  const [resultStartDate, setResultStartDate] = useState(yesterday);
  const [resultEndDate, setResultEndDate] = useState(yesterday);
  const [resultEmployeeFilter, setResultEmployeeFilter] = useState('');
  const [resultProjectFilter, setResultProjectFilter] = useState('');
  const [resultTaskFilter, setResultTaskFilter] = useState('');
  const [appliedResultStartDate, setAppliedResultStartDate] = useState(yesterday);
  const [appliedResultEndDate, setAppliedResultEndDate] = useState(yesterday);
  const [appliedResultEmployeeFilter, setAppliedResultEmployeeFilter] = useState('');
  const [appliedResultProjectFilter, setAppliedResultProjectFilter] = useState('');
  const [appliedResultTaskFilter, setAppliedResultTaskFilter] = useState('');
  const [hasAppliedResultFilters, setHasAppliedResultFilters] = useState(false);
  const [isCorrectionOpen, setIsCorrectionOpen] = useState(false);
  const [isSavingCorrection, setIsSavingCorrection] = useState(false);
  const [correctionEmployeeId, setCorrectionEmployeeId] = useState('');
  const [correctionDate, setCorrectionDate] = useState(yesterday);
  const [correctionEntryId, setCorrectionEntryId] = useState('');
  const [correctionTaskId, setCorrectionTaskId] = useState('');
  const [correctionTimeSpent, setCorrectionTimeSpent] = useState('');
  const [correctionCount, setCorrectionCount] = useState('');
  const [correctionTimeCount, setCorrectionTimeCount] = useState('');
  const [correctionComment, setCorrectionComment] = useState('');

  const monthDates = useMemo(() => {
    const year = Number(selectedYear);
    const monthIndex = Number(selectedMonth) - 1;
    if (!Number.isFinite(year) || !Number.isFinite(monthIndex) || monthIndex < 0 || monthIndex > 11) return [];
    const start = new Date(year, monthIndex, 1);
    const end = new Date(year, monthIndex + 1, 0);
    const dates: string[] = [];
    for (let d = new Date(start); d <= end; d.setDate(d.getDate() + 1)) {
      dates.push(toLocalISODate(d));
    }
    return dates;
  }, [selectedMonth, selectedYear]);

  const taskOptions = useMemo(
    () =>
      tasks
        .filter((task) => task.status === 'Active' && (!projectFilter || task.projectId === projectFilter))
        .map((task) => {
          const project = projects.find((item) => item.id === task.projectId);
          return { value: task.id, label: project ? task.name + ' (' + project.name + ')' : task.name };
        }),
    [projectFilter, projects, tasks],
  );

  const performanceRecords = useMemo<PerformanceRecord[]>(() => {
    if (!showResults || !hasAppliedResultFilters || monthDates.length === 0) return [];

    if (!appliedResultStartDate || !appliedResultEndDate) return [];
    if (appliedResultStartDate > appliedResultEndDate) return [];

    const employees = appliedResultEmployeeFilter
      ? allEmployees.filter((employee) => employee.id === appliedResultEmployeeFilter && employee.status === 'Active')
      : allEmployees.filter((employee) => employee.status === 'Active');

    const records: PerformanceRecord[] = [];

    const datesInRange = monthDates.filter((date) => date >= appliedResultStartDate && date <= appliedResultEndDate);

    employees.forEach((employee) => {
      datesInRange.forEach((targetDate) => {
        const attendance = allAttendance.find((item) => item.employeeId === employee.id && item.date === targetDate);
        const attendanceStatus = attendance?.status || 'Not Marked';

        const assignments = taskAssignments.filter((assignment) => {
          if (assignment.employeeId !== employee.id || assignment.status !== 'Active') return false;
          if (!isDateInRange(targetDate, assignment.startDate, assignment.endDate)) return false;
          if (appliedResultProjectFilter && assignment.projectId !== appliedResultProjectFilter) return false;
          if (appliedResultTaskFilter && assignment.taskId !== appliedResultTaskFilter) return false;
          return true;
        });

        const eodEntries = allEODEntries.filter((entry) => {
          if (entry.employeeId !== employee.id || entry.date !== targetDate) return false;
          if (appliedResultProjectFilter && entry.projectId !== appliedResultProjectFilter) return false;
          if (appliedResultTaskFilter && entry.taskId !== appliedResultTaskFilter) return false;
          return true;
        });

        if ((appliedResultProjectFilter || appliedResultTaskFilter) && assignments.length === 0 && eodEntries.length === 0) return;

        const dailyAssignments = buildDailyAssignmentList(employee.id, targetDate, assignments, eodEntries, tasks);

        const assignedTaskNames = dailyAssignments
          .map((assignment) => tasks.find((task) => task.id === assignment.taskId)?.name || 'Unknown Task')
          .filter((taskName, index, list) => list.indexOf(taskName) === index);

        const eodCount = eodEntries.reduce((sum, entry) => sum + (entry.count ?? 0), 0);
        const timeLogged = eodEntries.reduce((sum, entry) => sum + (entry.timeSpent || 0), 0);
        const comments =
          eodEntries
            .map((entry) => entry.comment?.trim())
            .filter(Boolean)
            .join('; ') || 'No comments';

        const normalizedStatus =
          attendanceStatus === 'On Leave' ? 'Absent' : attendanceStatus;
        const isZeroDay = normalizedStatus === 'Absent' || normalizedStatus === 'Holiday' || isFixedOffDay(targetDate);
        const metrics = dailyAssignments.map((assignment) => {
          const task = tasks.find((item) => item.id === assignment.taskId);
          const entry = eodEntries.find((item) => item.taskId === assignment.taskId);
          return buildTaskMetric(assignment, task, entry, isZeroDay);
        });
        const scoredTasks = metrics.filter((metric) => metric.isAssigned && metric.finalPct > 0);
        const achievedPct =
          scoredTasks.length > 0
            ? round1(scoredTasks.reduce((sum, metric) => sum + metric.finalPct, 0) / scoredTasks.length)
            : 0;

        records.push({
          date: targetDate,
          employeeId: employee.id,
          employeeName: employee.name,
          attendance: attendanceStatus,
          assignedTasks: assignedTaskNames.length > 0 ? assignedTaskNames.join(', ') : 'No assigned tasks',
          taskCount: assignedTaskNames.length,
          eodCount,
          timeLogged: Number(timeLogged.toFixed(2)),
          comments,
          achievedPct,
        });
      });
    });

    return records;
  }, [
    allAttendance,
    allEmployees,
    allEODEntries,
    monthDates,
    employeeFilter,
    appliedResultStartDate,
    appliedResultEndDate,
    appliedResultEmployeeFilter,
    appliedResultProjectFilter,
    appliedResultTaskFilter,
    hasAppliedResultFilters,
    showResults,
    taskAssignments,
    tasks,
  ]);

  const totalRecords = performanceRecords.length;
  const presentCount = totalRecords > 0 ? performanceRecords.filter((record) => record.attendance === 'Present').length : 0;
  const totalTimeLogged = totalRecords > 0 ? performanceRecords.reduce((sum, record) => sum + (record.timeLogged || 0), 0) : 0;
  const eodSubmittedCount = totalRecords > 0 ? performanceRecords.filter((record) => record.timeLogged > 0).length : 0;

  const columns: Column<PerformanceRecord>[] = [
    { key: 'date', label: 'Date', sortable: true, render: (r) => formatDDMMYYYY(r.date) },
    { key: 'employeeName', label: 'Employee', sortable: true },
    { key: 'attendance', label: 'Attendance', sortable: true },
    { key: 'assignedTasks', label: 'Assigned Tasks' },
    { key: 'eodCount', label: 'EOD Count', sortable: true },
    { key: 'timeLogged', label: 'Time Logged (h)', sortable: true },
    { key: 'comments', label: 'Comments' },
    {
      key: 'achievedPct',
      label: 'Achieved %',
      sortable: true,
      render: (record) => <span className="text-sm text-gray-900">{record.achievedPct}%</span>,
    },
  ];

  const filters = [
    {
      key: 'month',
      label: 'Month',
      value: selectedMonth,
      onChange: setSelectedMonth,
      options: Array.from({ length: 12 }).map((_, index) => {
        const value = String(index + 1);
        const label = new Date(2000, index, 1).toLocaleString('en-US', { month: 'long' });
        return { value, label };
      }),
    },
    {
      key: 'year',
      label: 'Year',
      value: selectedYear,
      onChange: setSelectedYear,
      options: Array.from({ length: 6 }).map((_, offset) => {
        const value = String(now.getFullYear() - 2 + offset);
        return { value, label: value };
      }),
    },
    {
      key: 'employee',
      label: 'Employee',
      value: employeeFilter,
      onChange: setEmployeeFilter,
      options: allEmployees
        .filter((employee) => employee.status === 'Active')
        .map((employee) => ({ value: employee.id, label: employee.name })),
    },
    {
      key: 'project',
      label: 'Project',
      value: projectFilter,
      onChange: (value: string) => {
        setProjectFilter(value);
        setTaskFilter('');
      },
      options: projects.filter((project) => project.status === 'Active').map((project) => ({ value: project.id, label: project.name })),
    },
    { key: 'task', label: 'Task', value: taskFilter, onChange: setTaskFilter, options: taskOptions },
  ];

  const handleApplyFilters = () => {
    setError('');

    if (!selectedMonth || !selectedYear) {
      setError('Please select month and year.');
      setShowResults(true);
      return;
    }
    if (employeeFilter && !allEmployees.some((employee) => employee.id === employeeFilter && employee.status === 'Active')) {
      setError('Selected employee is not active.');
      setShowResults(true);
      return;
    }

    setShowResults(true);
    toast.success('Monthly filters applied.');
  };

  const resultFilters = [
    { key: 'startDate', label: 'Start Date', value: resultStartDate, onChange: setResultStartDate, type: 'date' as const },
    { key: 'endDate', label: 'End Date', value: resultEndDate, onChange: setResultEndDate, type: 'date' as const },
    {
      key: 'resultEmployee',
      label: 'Employee',
      value: resultEmployeeFilter,
      onChange: setResultEmployeeFilter,
      options: allEmployees.filter((e) => e.status === 'Active').map((e) => ({ value: e.id, label: e.name })),
    },
    {
      key: 'resultProject',
      label: 'Project',
      value: resultProjectFilter,
      onChange: (value: string) => {
        setResultProjectFilter(value);
        setResultTaskFilter('');
      },
      options: projects.filter((p) => p.status === 'Active').map((p) => ({ value: p.id, label: p.name })),
    },
    {
      key: 'resultTask',
      label: 'Task',
      value: resultTaskFilter,
      onChange: setResultTaskFilter,
      options: tasks
        .filter((t) => t.status === 'Active' && (!resultProjectFilter || t.projectId === resultProjectFilter))
        .map((t) => ({ value: t.id, label: t.name })),
    },
  ];

  const handleApplyResultFilters = () => {
    if (!resultStartDate || !resultEndDate) {
      toast.error('Please select both start date and end date.');
      return;
    }
    if (resultStartDate > resultEndDate) {
      toast.error('Start Date cannot be greater than End Date.');
      return;
    }
    setAppliedResultStartDate(resultStartDate);
    setAppliedResultEndDate(resultEndDate);
    setAppliedResultEmployeeFilter(resultEmployeeFilter);
    setAppliedResultProjectFilter(resultProjectFilter);
    setAppliedResultTaskFilter(resultTaskFilter);
    setHasAppliedResultFilters(true);
    toast.success('Results filters applied.');
  };

  const correctionEntries = useMemo(() => {
    if (!correctionEmployeeId || !correctionDate) return [];
    return allEODEntries.filter((entry) => entry.employeeId === correctionEmployeeId && entry.date === correctionDate);
  }, [allEODEntries, correctionDate, correctionEmployeeId]);

  const correctionAssignableTasks = useMemo(
    () =>
      tasks
        .filter((task) => task.status === 'Active')
        .map((task) => {
          const project = projects.find((projectItem) => projectItem.id === task.projectId);
          return {
            id: task.id,
            name: project ? `${task.name} (${project.name})` : task.name,
          };
        }),
    [projects, tasks],
  );

  const handleSelectCorrectionEntry = (entryId: string) => {
    setCorrectionEntryId(entryId);
    const selected = correctionEntries.find((entry) => entry.id === entryId);
    if (!selected) return;
    setCorrectionTaskId(selected.taskId);
    setCorrectionTimeSpent(String(selected.timeSpent ?? ''));
    setCorrectionCount(selected.count == null ? '' : String(selected.count));
    setCorrectionTimeCount(selected.timeCount == null ? '' : String(selected.timeCount));
    setCorrectionComment(selected.comment || '');
  };

  const handleSaveCorrection = async () => {
    if (!correctionEmployeeId || !correctionDate || !correctionEntryId || !correctionTaskId) {
      toast.error('Select employee, date, entry and corrected task.');
      return;
    }
    const timeSpent = Number(correctionTimeSpent);
    if (!Number.isFinite(timeSpent) || timeSpent <= 0) {
      toast.error('Enter valid Time Spent in hours.');
      return;
    }
    setIsSavingCorrection(true);
    try {
      await correctEODEntry({
        entryId: correctionEntryId,
        employeeId: correctionEmployeeId,
        date: correctionDate,
        taskId: correctionTaskId,
        timeSpent,
        count: correctionCount === '' ? null : Number(correctionCount),
        timeCount: correctionTimeCount === '' ? null : Number(correctionTimeCount),
        comment: correctionComment,
      });
      toast.success('EOD correction saved and report refreshed.');
      setIsCorrectionOpen(false);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Unable to save correction.');
    } finally {
      setIsSavingCorrection(false);
    }
  };

  // Export updated to match Report Dashboard.xlsx (Data/Attendance/Performance Report/IPR),
  // while leaving the on-screen report behavior unchanged.
  const handleExportToExcel = () => {
    if (!showResults || monthDates.length === 0) {
      toast.error('Please apply filters and generate the report first.');
      return;
    }

    if (dataError) {
      toast.error('Unable to export because Supabase data did not load: ' + dataError);
      return;
    }

    try {

    const year = Number(selectedYear);
    const monthIndex = Number(selectedMonth) - 1;
    const monthStart = new Date(year, monthIndex, 1);
    const monthText = monthLabel(monthStart);
    const employees = employeeFilter
      ? allEmployees.filter((employee) => employee.id === employeeFilter && employee.status === 'Active')
      : allEmployees.filter((employee) => employee.status === 'Active');

    if (employees.length === 0) {
      toast.error('No active employees found for the selected filters.');
      return;
    }

    const attendanceByEmployeeDate = new Map<string, string>();
    allAttendance.forEach((item) => {
      if (monthDates.includes(item.date)) {
        attendanceByEmployeeDate.set(item.employeeId + '|' + item.date, item.status);
      }
    });

    const assignmentsFor = (employeeId: string, date: string) =>
      taskAssignments.filter((assignment) => {
        if (assignment.employeeId !== employeeId || assignment.status !== 'Active') return false;
        if (!isDateInRange(date, assignment.startDate, assignment.endDate)) return false;
        if (projectFilter && assignment.projectId !== projectFilter) return false;
        if (taskFilter && assignment.taskId !== taskFilter) return false;
        return true;
      });

    const eodsFor = (employeeId: string, date: string) =>
      allEODEntries.filter((entry) => {
        if (entry.employeeId !== employeeId || entry.date !== date) return false;
        if (projectFilter && entry.projectId !== projectFilter) return false;
        if (taskFilter && entry.taskId !== taskFilter) return false;
        return true;
      });

    const dataRows: ExcelCell[][] = [];
    const attendance1Rows: ExcelCell[][] = [];
    const attendance2Rows: ExcelCell[][] = [];
    const reportRows: ExcelCell[][] = [];
    const iprRows: ExcelCell[][] = [];

    dataRows.push([
      'User Details',
      '',
      '',
      'TASK 1',
      '',
      '',
      '',
      '',
      '',
      '',
      '',
      '',
      'TASK 2',
      '',
      '',
      '',
      '',
      '',
      '',
      '',
      '',
      '',
      'TASK 3',
      '',
      '',
      '',
      '',
      '',
      '',
      '',
      '',
      '',
    ]);
    dataRows.push([
      'Name',
      'Emp Code',
      'Date',
      'Nature of Work',
      'Task Type',
      'Full day Target(8 hours)',
      'Time Spend on Task',
      'Hourly target(Count)',
      'Counts Done',
      'Time Target',
      'Hourly Target(Time)',
      'Time Done',
      'Final',
      'Nature of Work',
      'Task Type',
      'Full day Target(8 hours)',
      'Time Spend on Task',
      'Hourly target(Count)',
      'Counts Done',
      'Time Target',
      'Hourly Target(Time)',
      'Time Done',
      'Final',
      'Nature of Work',
      'Task Type',
      'Full day Target(8 hours)',
      'Time Spend on Task',
      'Hourly target(Count)',
      'Counts Done',
      'Time Target',
      'Hourly Target(Time)',
      'Time Done',
      'Final',
      'Achieved %',
      'Day',
      'Month',
      'Daily Target',
      'Daily Done',
    ]);

    attendance1Rows.push(['S.No', 'Employee Name', 'Employee No.', 'Job Role', 'Present Count', 'Absent Count', 'Week Off', 'Month']);
    reportRows.push(['Month', 'S. No.', 'Emp Code', 'Employee Name', 'DOJ', 'DOL', 'Role', 'Project', 'Location', 'Nature of Work', 'Present Days', 'Target Daily', 'Target Monthly', 'Achieved', 'Achieved %']);

    const presentCountByEmployee = new Map<string, number>();
    const absentCountByEmployee = new Map<string, number>();
    const weekOffByEmployee = new Map<string, number>();
    const presentDaysByEmployee = new Map<string, number>();
    const targetByEmployee = new Map<string, number>();
    const achievedByEmployee = new Map<string, number>();
    const dailyAchievedPctByEmployee = new Map<string, Record<string, number>>();
    const workedDaysByEmployeeTask = new Map<string, Map<string, number>>();

    employees.forEach((employee) => {
      presentCountByEmployee.set(employee.id, 0);
      absentCountByEmployee.set(employee.id, 0);
      weekOffByEmployee.set(employee.id, 0);
      presentDaysByEmployee.set(employee.id, 0);
      targetByEmployee.set(employee.id, 0);
      achievedByEmployee.set(employee.id, 0);
      dailyAchievedPctByEmployee.set(employee.id, {});
      workedDaysByEmployeeTask.set(employee.id, new Map<string, number>());
    });

    monthDates.forEach((date) => {
      employees.forEach((employee) => {
        const rawStatus = attendanceByEmployeeDate.get(employee.id + '|' + date) || 'Not Marked';
        const isOff = isFixedOffDay(date);
        const normalizedStatus =
          isOff ? 'Week Off' :
          rawStatus === 'On Leave' ? 'Absent' :
          rawStatus;
        const isZeroDay = normalizedStatus === 'Absent' || isOff || normalizedStatus === 'Holiday';

        if (normalizedStatus === 'Present') {
          presentCountByEmployee.set(employee.id, (presentCountByEmployee.get(employee.id) || 0) + 1);
          presentDaysByEmployee.set(employee.id, (presentDaysByEmployee.get(employee.id) || 0) + 1);
        } else if (normalizedStatus === 'Half Day') {
          presentCountByEmployee.set(employee.id, (presentCountByEmployee.get(employee.id) || 0) + 0.5);
          presentDaysByEmployee.set(employee.id, (presentDaysByEmployee.get(employee.id) || 0) + 0.5);
          absentCountByEmployee.set(employee.id, (absentCountByEmployee.get(employee.id) || 0) + 0.5);
        } else if (normalizedStatus === 'Absent') {
          absentCountByEmployee.set(employee.id, (absentCountByEmployee.get(employee.id) || 0) + 1);
        } else if (isOff) {
          weekOffByEmployee.set(employee.id, (weekOffByEmployee.get(employee.id) || 0) + 1);
        }

        const assignments = assignmentsFor(employee.id, date);
        const eods = eodsFor(employee.id, date);
        const dailyAssignments = buildDailyAssignmentList(employee.id, date, assignments, eods, tasks);

        const row: ExcelCell[] = [employee.name, employee.employeeCode, formatDDMMYYYY(date)];

        const metrics: TaskExportMetric[] = [];

        for (let idx = 0; idx < 3; idx++) {
          const assignment = dailyAssignments[idx];
          const task = assignment ? tasks.find((item) => item.id === assignment.taskId) : undefined;
          const entry = assignment
            ? eods.find((item) => item.assignmentId === assignment.id || item.taskId === assignment.taskId)
            : undefined;
          const metric = buildTaskMetric(assignment, task, entry, isZeroDay);
          const finalFormula =
            !metric.isAssigned
              ? '=0'
              : metric.taskType === 'Non-Measurable'
                ? `=IF(RC[-6]=0,0,${round1(toNum(assignment?.taskWeightage ?? task?.weightage))})`
                : finalPctFormula();

          metrics.push(metric);

          if (assignment && !isZeroDay && metric.timeSpent > 0) {
            const bucket = workedDaysByEmployeeTask.get(employee.id)!;
            bucket.set(assignment.taskId, (bucket.get(assignment.taskId) || 0) + 1);
          }

          row.push(
            metric.isAssigned ? metric.taskName : { t: 'Number', v: 0 },
            metric.isAssigned ? metric.taskType : '',
            { t: 'Number', v: metric.countTarget },
            { t: 'Number', v: metric.timeSpent },
            { t: 'Number', v: metric.hourlyCountTarget, f: hourlyCountFormula() },
            { t: 'Number', v: metric.countsDone },
            { t: 'Number', v: metric.timeTarget },
            { t: 'Number', v: metric.hourlyTimeTarget, f: hourlyTimeFormula() },
            { t: 'Number', v: metric.timeDone },
            { t: 'Number', v: round1(metric.finalPct), f: finalFormula },
          );
        }

        const assignedTaskCount = metrics.filter((metric) => metric.isAssigned).length;
        const achievedPct = assignedTaskCount > 0
          ? round1(metrics.reduce((sum, metric) => sum + round1(metric.finalPct), 0) / assignedTaskCount)
          : 0;
        const dailyTarget = metrics.reduce((sum, metric) => sum + metric.dailyTarget, 0);
        const dailyDone = dailyTarget > 0 ? (achievedPct / 100) * dailyTarget : 0;

        row.push(
          { t: 'Number', v: achievedPct, f: achievedPctFormulaR1C1() },
          dayName(date),
          monthText,
          { t: 'Number', v: round1(dailyTarget), f: dailyTargetFormulaR1C1() },
          { t: 'Number', v: round1(dailyDone), f: dailyDoneFormulaR1C1() },
        );

        dataRows.push(row);

        targetByEmployee.set(employee.id, (targetByEmployee.get(employee.id) || 0) + dailyTarget);
        achievedByEmployee.set(employee.id, (achievedByEmployee.get(employee.id) || 0) + dailyDone);
        dailyAchievedPctByEmployee.get(employee.id)![date] = achievedPct;
      });
    });

    employees.forEach((employee, index) => {
      attendance1Rows.push([
        index + 1,
        employee.name,
        employee.employeeCode,
        employee.jobRole || '',
        presentCountByEmployee.get(employee.id) || 0,
        absentCountByEmployee.get(employee.id) || 0,
        weekOffByEmployee.get(employee.id) || 0,
        monthText,
      ]);
    });

    // Attendance 2 (date-wise matrix)
    attendance2Rows.push([
      'S.No',
      'Employee Name',
      'Employee No.',
      'Role',
      ...monthDates.map((d) => formatDDMMYYYY(d)),
    ]);

    employees.forEach((employee, index) => {
      const row: ExcelCell[] = [
        index + 1,
        employee.name,
        employee.employeeCode,
        employee.jobRole || '',
      ];

      monthDates.forEach((date) => {
        const rawStatus = attendanceByEmployeeDate.get(employee.id + '|' + date) || '';
        const isOff = isFixedOffDay(date);
        const normalized =
          isOff ? 'Week Off' :
          rawStatus === 'On Leave' ? 'Absent' :
          rawStatus;

        if (normalized === 'Present') row.push('P');
        else if (normalized === 'Absent') row.push('A');
        else if (normalized === 'Half Day') row.push('HD');
        else if (normalized === 'Week Off') row.push('W');
        else row.push('');
      });

      attendance2Rows.push(row);
    });

    employees.forEach((employee, index) => {
      const presentDays = presentDaysByEmployee.get(employee.id) || 0;
      const targetMonthly = targetByEmployee.get(employee.id) || 0;
      const targetDaily = presentDays > 0 ? targetMonthly / presentDays : 0;
      const achieved = achievedByEmployee.get(employee.id) || 0;
      const achievedPct = targetMonthly > 0 ? (achieved / targetMonthly) * 100 : 0;

      const taskUsage = workedDaysByEmployeeTask.get(employee.id) || new Map<string, number>();
      let dominantTaskId = '';
      let maxWorkedDays = -1;
      taskUsage.forEach((days, taskId) => {
        if (days > maxWorkedDays) {
          maxWorkedDays = days;
          dominantTaskId = taskId;
        }
      });

      // Fallback: if no EOD time was logged, use first assigned task in month to avoid blanks.
      if (!dominantTaskId) {
        const firstAssignment = monthDates
          .flatMap((date) => assignmentsFor(employee.id, date))
          .find(Boolean);
        dominantTaskId = firstAssignment?.taskId || '';
      }

      const dominantTask = dominantTaskId ? tasks.find((t) => t.id === dominantTaskId) : undefined;
      const dominantProject = dominantTask ? projects.find((p) => p.id === dominantTask.projectId) : undefined;
      const workName = dominantTask?.name || '';
      const projectName = dominantProject?.name || '';

      reportRows.push([
        monthText,
        index + 1,
        employee.employeeCode,
        employee.name,
        '',
        '',
        employee.jobRole || '',
        projectName,
        '',
        workName,
        {
          t: 'Number',
          v: presentDays,
          f: `=IFERROR(VLOOKUP(RC[-8],'Attendance 1'!C3:C5,3,FALSE),0)`,
        },
        {
          t: 'Number',
          v: round1(targetDaily),
          f: `=IF(RC[-1]=0,0,RC[1]/RC[-1])`,
        },
        {
          t: 'Number',
          v: round1(targetMonthly),
          f: `=IFERROR(SUMIF(Data!C2,RC[-10],Data!C37),0)`,
        },
        {
          t: 'Number',
          v: round1(achieved),
          f: `=IFERROR(SUMIF(Data!C2,RC[-11],Data!C38),0)`,
        },
        {
          t: 'Number',
          v: round1(achievedPct),
          f: `=IF(RC[-2]=0,0,(RC[-1]/RC[-2])*100)`,
        },
      ]);

      const iprRowNumber = iprRows.length + 2; // row 1 is IPR header
      const iprBase: ExcelCell[] = [
        employee.name,
        employee.employeeCode,
        {
          t: 'Number',
          v: round1(targetMonthly),
          f: `=IFERROR(VLOOKUP($B${iprRowNumber},'Performance Report'!$C:$O,11,FALSE),0)`,
        },
        {
          t: 'Number',
          v: round1(achieved),
          f: `=IFERROR(VLOOKUP($B${iprRowNumber},'Performance Report'!$C:$O,12,FALSE),0)`,
        },
        {
          t: 'Number',
          v: round1(achievedPct),
          f: `=IFERROR(VLOOKUP($B${iprRowNumber},'Performance Report'!$C:$O,13,FALSE),0)`,
        },
      ];

      const dateCells: ExcelCell[] = monthDates.map((date, dateIndex) => {
        const colLabel = excelColLabel(6 + dateIndex); // F onward in IPR
        return {
          t: 'Number',
          v: dailyAchievedPctByEmployee.get(employee.id)![date] ?? 0,
          f: `=IFERROR(SUMIFS(Data!$AH:$AH,Data!$B:$B,$B${iprRowNumber},Data!$C:$C,${colLabel}$1),0)`,
        };
      });

      iprRows.push([...iprBase, ...dateCells]);
    });

    const workbookXml = buildWorkbookXml([
      { name: 'Data', rows: dataRows },
      { name: 'Attendance 1', rows: attendance1Rows },
      { name: 'Attendance 2', rows: attendance2Rows },
      { name: 'Performance Report', rows: reportRows },
      { name: 'IPR', rows: [['Name', 'Emp Code', 'Target', 'Achieved', 'Achieved %', ...monthDates.map((d) => formatDDMMYYYY(d))], ...iprRows] },
    ]);

    const blob = new Blob([workbookXml], { type: 'application/vnd.ms-excel;charset=utf-8;' });
    const link = document.createElement('a');
    const url = URL.createObjectURL(blob);
    link.href = url;
    const stamp = new Date().toISOString().replace(/[:.]/g, '-');
    link.download = 'Report_Dashboard_' + monthText + '_' + stamp + '.xls';
    link.style.visibility = 'hidden';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
    toast.success('Performance report exported.');
    } catch (err) {
      console.error('Performance report export failed', err);
      toast.error(err instanceof Error ? err.message : 'Unable to export performance report.');
    }
  };

  const readCellText = (cell: Element | null) => {
    if (!cell) return '';
    const dataNode = cell.getElementsByTagName('Data')[0];
    return (dataNode?.textContent || '').trim();
  };

  const parseImportDate = (value: string) => {
    if (!value) return '';
    const asNum = Number(value);
    if (Number.isFinite(asNum) && asNum > 30000) {
      const excelEpoch = new Date(Date.UTC(1899, 11, 30));
      const parsed = new Date(excelEpoch.getTime() + asNum * 86400000);
      return `${parsed.getUTCFullYear()}-${pad2(parsed.getUTCMonth() + 1)}-${pad2(parsed.getUTCDate())}`;
    }
    const match = value.match(/^(\d{2})-(\d{2})-(\d{4})$/);
    if (match) return `${match[3]}-${match[2]}-${match[1]}`;
    return value;
  };

  const parseNum = (value: string) => {
    const num = Number(value);
    return Number.isFinite(num) ? num : 0;
  };

  const handleImportFile = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;
    try {
      const xmlText = await file.text();
      const dom = new DOMParser().parseFromString(xmlText, 'application/xml');
      const worksheets = Array.from(dom.getElementsByTagName('Worksheet'));
      const dataSheet = worksheets.find((sheet) => sheet.getAttribute('ss:Name') === 'Data');
      if (!dataSheet) throw new Error('Data sheet not found in imported file.');

      const rows = Array.from(dataSheet.getElementsByTagName('Row')).slice(2);
      const parsedRows = rows
        .map((row) => {
          const cells = Array.from(row.getElementsByTagName('Cell'));
          const employeeCode = readCellText(cells[1]);
          const date = parseImportDate(readCellText(cells[2]));
          if (!employeeCode || !date) return null;

          const task1Name = readCellText(cells[3]);
          const task1Type = (readCellText(cells[4]) === 'Non-Measurable' ? 'Non-Measurable' : 'Measurable') as 'Measurable' | 'Non-Measurable';
          const task1TimeSpent = parseNum(readCellText(cells[6]));
          const task1CountDone = parseNum(readCellText(cells[8]));
          const task1TimeDone = parseNum(readCellText(cells[11]));

          const task2Name = readCellText(cells[13]);
          const task2Type = (readCellText(cells[14]) === 'Non-Measurable' ? 'Non-Measurable' : 'Measurable') as 'Measurable' | 'Non-Measurable';
          const task2TimeSpent = parseNum(readCellText(cells[16]));
          const task2CountDone = parseNum(readCellText(cells[18]));
          const task2TimeDone = parseNum(readCellText(cells[21]));

          const task3Name = readCellText(cells[23]);
          const task3Type = (readCellText(cells[24]) === 'Non-Measurable' ? 'Non-Measurable' : 'Measurable') as 'Measurable' | 'Non-Measurable';
          const task3TimeSpent = parseNum(readCellText(cells[26]));
          const task3CountDone = parseNum(readCellText(cells[28]));
          const task3TimeDone = parseNum(readCellText(cells[31]));

          return {
            employeeCode,
            date,
            entries: [
              { taskName: task1Name, taskType: task1Type, timeSpent: task1TimeSpent, count: task1CountDone || null, timeCount: task1TimeDone || null },
              { taskName: task2Name, taskType: task2Type, timeSpent: task2TimeSpent, count: task2CountDone || null, timeCount: task2TimeDone || null },
              { taskName: task3Name, taskType: task3Type, timeSpent: task3TimeSpent, count: task3CountDone || null, timeCount: task3TimeDone || null },
            ],
          };
        })
        .filter((item): item is NonNullable<typeof item> => !!item);

      const result = await importPerformanceData(parsedRows);
      toast.success(`Imported ${result.imported} entries${result.skipped > 0 ? `, skipped ${result.skipped}` : ''}.`);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Unable to import report file.');
    } finally {
      event.target.value = '';
    }
  };

  return (
    <div className="space-y-6 pb-6">
      <div className="rounded-xl border border-gray-200 bg-gradient-to-r from-white to-gray-50/80 p-4 sm:p-5">
        <div className="flex flex-col gap-4 xl:flex-row xl:items-center xl:justify-between">
          <div>
            <h1 className="text-gray-900 text-xl sm:text-2xl font-semibold tracking-tight">Performance Report</h1>
            <p className="text-sm text-gray-600 mt-1">Analyze attendance, assigned tasks, EOD submissions, and productivity</p>
          </div>
          <div className="flex flex-col sm:flex-row gap-2 sm:justify-end">
            <Button onClick={() => setIsCorrectionOpen(true)} variant="secondary" className="flex items-center justify-center gap-2">
              EOD Correction
            </Button>
            <Button onClick={handleExportToExcel} disabled={!showResults} className="flex items-center justify-center gap-2">
              <FileSpreadsheet className="w-4 h-4" />
              Export to Excel
            </Button>
            <Button onClick={() => importInputRef.current?.click()} variant="secondary" className="flex items-center justify-center gap-2">
              <Upload className="w-4 h-4" />
              Import Excel
            </Button>
            <input ref={importInputRef} type="file" accept=".xls,.xml" onChange={handleImportFile} className="hidden" />
          </div>
        </div>
      </div>

      {dataError && (
        <Card className="border-red-200 bg-red-50/80">
          <CardContent className="pt-5 pb-5">
            <div className="flex items-start gap-2.5">
              <XCircle className="w-4 h-4 text-red-600 mt-0.5" />
              <p className="text-sm text-red-700 leading-relaxed">{dataError}</p>
            </div>
          </CardContent>
        </Card>
      )}

      {isLoading && (
        <Card className="border-gray-200">
          <CardContent className="pt-6 pb-6">
            <div className="space-y-3">
              <div className="h-2 w-48 rounded bg-gray-200 animate-pulse" />
              <div className="h-2 w-64 rounded bg-gray-200 animate-pulse" />
              <p className="text-sm text-gray-600">Loading report data...</p>
            </div>
          </CardContent>
        </Card>
      )}

      {error && (
        <Card className="border-red-200 bg-red-50">
          <CardContent className="pt-6">
            <div className="flex items-center gap-2">
              <XCircle className="w-5 h-5 text-red-600" />
              <p className="text-sm text-red-700">{error}</p>
            </div>
          </CardContent>
        </Card>
      )}

      <Card className="border-gray-200 shadow-sm">
        <CardHeader>
          <CardTitle className="text-base sm:text-lg">Filter Options</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            <FilterBar
              filters={filters}
              onClearAll={() => {
                setSelectedMonth(String(now.getMonth() + 1));
                setSelectedYear(String(now.getFullYear()));
                setEmployeeFilter('');
                setProjectFilter('');
                setTaskFilter('');
                setShowResults(true);
                setError('');
              }}
            />
            <div className="flex justify-end">
              <Button onClick={handleApplyFilters} className="min-w-36">Apply Filters</Button>
            </div>
            <div className="rounded-lg border border-gray-200 bg-gray-50 px-3 py-2 text-xs text-gray-600">
              Use month/year and optional employee/project/task filters, then click Apply.
            </div>
          </div>
        </CardContent>
      </Card>

      {showResults && (
        <Card className="border-gray-200 shadow-sm">
          <CardHeader>
            <CardTitle className="text-base sm:text-lg">Performance Report Results</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="mb-4">
              <FilterBar
                filters={resultFilters}
                onClearAll={() => {
                  setResultStartDate(yesterday);
                  setResultEndDate(yesterday);
                  setResultEmployeeFilter('');
                  setResultProjectFilter('');
                  setResultTaskFilter('');
                  setAppliedResultStartDate(yesterday);
                  setAppliedResultEndDate(yesterday);
                  setAppliedResultEmployeeFilter('');
                  setAppliedResultProjectFilter('');
                  setAppliedResultTaskFilter('');
                  setHasAppliedResultFilters(false);
                }}
              />
            </div>
            <div className="mb-4 flex justify-end">
              <Button onClick={handleApplyResultFilters} className="min-w-36">Apply Filters</Button>
            </div>
            {hasAppliedResultFilters ? (
              <DataTable
                data={performanceRecords}
                columns={columns}
                searchKeys={['employeeName', 'assignedTasks', 'comments']}
                searchPlaceholder="Search employee, task, or comments..."
                emptyMessage="No records found for the selected filters"
              />
            ) : (
              <div className="rounded-lg border border-dashed border-gray-300 bg-gray-50 px-4 py-6 text-center">
                <p className="text-sm text-gray-700">Click Apply Filters to view results.</p>
              </div>
            )}
          </CardContent>
        </Card>
      )}

      {!isLoading && showResults && hasAppliedResultFilters && performanceRecords.length === 0 && (
        <Card className="border-dashed border-gray-300">
          <CardContent className="py-10 text-center">
            <p className="text-sm text-gray-700">No records found for the selected filters.</p>
            <p className="text-xs text-gray-500 mt-1">Try clearing project/task filters or selecting a different month.</p>
          </CardContent>
        </Card>
      )}

      <Modal
        isOpen={isCorrectionOpen}
        onClose={() => setIsCorrectionOpen(false)}
        title="EOD Correction Desk"
        footer={
          <div className="flex justify-end gap-2">
            <Button variant="secondary" onClick={() => setIsCorrectionOpen(false)}>Cancel</Button>
            <Button onClick={handleSaveCorrection} disabled={isSavingCorrection}>
              {isSavingCorrection ? 'Saving...' : 'Save Correction'}
            </Button>
          </div>
        }
      >
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          <div>
            <label className="block text-sm text-gray-700 mb-1.5">Employee</label>
            <select className="w-full px-3 py-2 bg-gray-50 border border-gray-300 rounded-lg" value={correctionEmployeeId} onChange={(e) => {
              setCorrectionEmployeeId(e.target.value);
              setCorrectionEntryId('');
              setCorrectionTaskId('');
            }}>
              <option value="">Select Employee</option>
              {allEmployees.filter((e) => e.status === 'Active').map((e) => <option key={e.id} value={e.id}>{e.name}</option>)}
            </select>
          </div>
          <div>
            <label className="block text-sm text-gray-700 mb-1.5">Date</label>
            <input className="w-full px-3 py-2 bg-gray-50 border border-gray-300 rounded-lg" type="date" value={correctionDate} onChange={(e) => {
              setCorrectionDate(e.target.value);
              setCorrectionEntryId('');
              setCorrectionTaskId('');
            }} />
          </div>
          <div className="md:col-span-2">
            <label className="block text-sm text-gray-700 mb-1.5">Existing EOD Entry</label>
            <select className="w-full px-3 py-2 bg-gray-50 border border-gray-300 rounded-lg" value={correctionEntryId} onChange={(e) => handleSelectCorrectionEntry(e.target.value)}>
              <option value="">Select entry</option>
              {correctionEntries.map((entry) => {
                const t = tasks.find((task) => task.id === entry.taskId);
                return <option key={entry.id} value={entry.id}>{(t?.name || 'Unknown Task') + ` | Time: ${entry.timeSpent}h`}</option>;
              })}
            </select>
          </div>
          <div className="md:col-span-2">
            <label className="block text-sm text-gray-700 mb-1.5">Correct Task</label>
            <select className="w-full px-3 py-2 bg-gray-50 border border-gray-300 rounded-lg" value={correctionTaskId} onChange={(e) => setCorrectionTaskId(e.target.value)}>
              <option value="">Select corrected task</option>
              {correctionAssignableTasks.map((task) => <option key={task.id} value={task.id}>{task.name}</option>)}
            </select>
          </div>
          <div>
            <label className="block text-sm text-gray-700 mb-1.5">Time Spent (h)</label>
            <input className="w-full px-3 py-2 bg-gray-50 border border-gray-300 rounded-lg" value={correctionTimeSpent} onChange={(e) => setCorrectionTimeSpent(e.target.value)} />
          </div>
          <div>
            <label className="block text-sm text-gray-700 mb-1.5">Count</label>
            <input className="w-full px-3 py-2 bg-gray-50 border border-gray-300 rounded-lg" value={correctionCount} onChange={(e) => setCorrectionCount(e.target.value)} />
          </div>
          <div>
            <label className="block text-sm text-gray-700 mb-1.5">Task Duration (mins)</label>
            <input className="w-full px-3 py-2 bg-gray-50 border border-gray-300 rounded-lg" value={correctionTimeCount} onChange={(e) => setCorrectionTimeCount(e.target.value)} />
          </div>
          <div className="md:col-span-2">
            <label className="block text-sm text-gray-700 mb-1.5">Comment</label>
            <input className="w-full px-3 py-2 bg-gray-50 border border-gray-300 rounded-lg" value={correctionComment} onChange={(e) => setCorrectionComment(e.target.value)} />
          </div>
        </div>
      </Modal>
    </div>
  );
}
