import React from 'react';
import { createContext, ReactNode, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { useRef } from 'react';
import { supabase } from '../lib/supabase';
import { addDaysISO, monthEndISO, todayISO } from '../lib/dates';
import { useAuth } from './AuthContext';
import {
  Attendance,
  Employee,
  EODEntry,
  Project,
  Task,
  TaskAssignment,
} from '../data/mockData';

type DbStatus = 'Active' | 'Inactive';
type DbRole = 'Admin' | 'Employee';

interface ProfileRow {
  id: string;
  user_id: string | null;
  name: string;
  employee_code: string;
  email: string;
  job_role: string | null;
  role: DbRole;
  status: DbStatus;
}

interface ProjectRow {
  id: string;
  name: string;
  project_link: string | null;
  status: DbStatus;
}

interface TaskRow {
  id: string;
  project_id: string;
  name: string;
  type: 'Measurable' | 'Non-Measurable';
  complexity: 'Low' | 'Medium' | 'High' | null;
  weightage: number;
  target_count: number | null;
  target_time_count: number | null;
  status: DbStatus;
}

interface AttendanceRow {
  id: string;
  employee_id: string;
  date: string;
  status: Attendance['status'];
  half_day_type: Attendance['halfDayType'] | null;
}

interface TaskAssignmentRow {
  id: string;
  employee_id: string;
  project_id: string;
  task_id: string;
  duration: TaskAssignment['duration'];
  start_date: string;
  end_date: string;
  status: TaskAssignment['status'];
  task_type: 'Measurable' | 'Non-Measurable' | null;
  task_complexity: 'Low' | 'Medium' | 'High' | null;
  task_weightage: number | null;
  target_count: number | null;
  target_time_count: number | null;
}

interface EODEntryRow {
  id: string;
  employee_id: string;
  date: string;
  project_id: string;
  task_id: string;
  assignment_id: string | null;
  time_spent: number;
  count: number | null;
  time_count: number | null;
  comment: string | null;
  productivity: number | null;
  status: EODEntry['status'];
  is_locked: boolean;
  created_at: string;
}

type EmployeeForm = Omit<Employee, 'id' | 'authUserId'>;
type ProjectForm = Omit<Project, 'id'>;
type TaskForm = Omit<Task, 'id'>;
type TaskSaveOptions = {
  applyToPreviousTargets?: boolean;
  previousTargetMode?: 'all' | 'range';
  previousTargetStartDate?: string;
  previousTargetEndDate?: string;
};
type AssignmentSnapshotRow = Pick<
  TaskAssignmentRow,
  'task_type' | 'task_complexity' | 'task_weightage' | 'target_count' | 'target_time_count'
>;

interface EODSubmission {
  assignmentId?: string;
  projectId: string;
  taskId: string;
  timeSpent: number;
  count?: number | null;
  timeCount?: number | null;
  comment: string;
  productivity?: number | null;
}

interface EODCorrectionInput {
  entryId: string;
  employeeId: string;
  date: string;
  taskId: string;
  timeSpent: number;
  count?: number | null;
  timeCount?: number | null;
  comment?: string;
}

interface PerformanceImportRow {
  employeeCode: string;
  date: string;
  entries: Array<{
    taskName: string;
    taskType: 'Measurable' | 'Non-Measurable';
    timeSpent: number;
    count: number | null;
    timeCount: number | null;
  }>;
}

interface EmsDataContextType {
  employees: Employee[];
  projects: Project[];
  tasks: Task[];
  attendance: Attendance[];
  taskAssignments: TaskAssignment[];
  eodEntries: EODEntry[];
  isLoading: boolean;
  error: string;
  refresh: () => Promise<void>;
  saveEmployee: (employee: EmployeeForm, id?: string, password?: string) => Promise<void>;
  deleteEmployee: (employee: Employee) => Promise<void>;
  saveProject: (project: ProjectForm, id?: string) => Promise<void>;
  deleteProject: (id: string) => Promise<void>;
  saveTask: (task: TaskForm, id?: string, options?: TaskSaveOptions) => Promise<void>;
  deleteTask: (id: string) => Promise<void>;
  upsertAttendance: (records: Omit<Attendance, 'id'>[]) => Promise<void>;
  assignTasks: (
    employeeIds: string[],
    taskIds: string[],
    date: string,
    duration: 'Daily' | 'Weekly' | 'Monthly',
  ) => Promise<void>;
  repeatAssignments: (sourceDate: string, targetDate: string) => Promise<number>;
  replaceEmployeeAssignmentsForDate: (
    employeeId: string,
    date: string,
    taskIds: string[],
  ) => Promise<void>;
  deleteTaskAssignment: (assignmentId: string) => Promise<void>;
  submitEODEntries: (employeeId: string, date: string, entries: EODSubmission[]) => Promise<void>;
  correctEODEntry: (payload: EODCorrectionInput) => Promise<void>;
  importPerformanceData: (rows: PerformanceImportRow[]) => Promise<{ imported: number; skipped: number }>;
}

const EmsDataContext = createContext<EmsDataContextType | undefined>(undefined);

function toEmployee(row: ProfileRow): Employee {
  return {
    id: row.id,
    authUserId: row.user_id,
    name: row.name,
    employeeCode: row.employee_code,
    email: row.email,
    jobRole: row.job_role ?? '',
    role: row.role,
    status: row.status,
  };
}

function toProject(row: ProjectRow): Project {
  return {
    id: row.id,
    name: row.name,
    link: row.project_link,
    status: row.status,
  };
}

function toTask(row: TaskRow): Task {
  return {
    id: row.id,
    projectId: row.project_id,
    name: row.name,
    type: row.type,
    complexity: row.complexity,
    weightage: row.weightage,
    targetCount: row.target_count ?? 'N/A',
    targetTimeCount: row.target_time_count ?? 'N/A',
    status: row.status,
  };
}

function toAttendance(row: AttendanceRow): Attendance {
  return {
    id: row.id,
    employeeId: row.employee_id,
    date: row.date,
    status: row.status,
    halfDayType: row.half_day_type ?? undefined,
  };
}

function toTaskAssignment(row: TaskAssignmentRow): TaskAssignment {
  return {
    id: row.id,
    employeeId: row.employee_id,
    projectId: row.project_id,
    taskId: row.task_id,
    duration: row.duration,
    startDate: row.start_date,
    endDate: row.end_date,
    status: row.status,
    taskType: row.task_type ?? undefined,
    taskComplexity: row.task_complexity,
    taskWeightage: row.task_weightage,
    targetCount: row.target_count,
    targetTimeCount: row.target_time_count,
  };
}

function toEODEntry(row: EODEntryRow): EODEntry {
  return {
    id: row.id,
    employeeId: row.employee_id,
    date: row.date,
    projectId: row.project_id,
    taskId: row.task_id,
    assignmentId: row.assignment_id,
    timeSpent: Number(row.time_spent),
    count: row.count ?? undefined,
    timeCount: row.time_count,
    comment: row.comment ?? '',
    productivity: row.productivity,
    status: row.status,
    isLocked: row.is_locked,
    createdAt: row.created_at,
  };
}

function employeeToRow(employee: EmployeeForm) {
  return {
    name: employee.name.trim(),
    employee_code: employee.employeeCode.trim(),
    email: employee.email.trim().toLowerCase(),
    job_role: employee.jobRole?.trim() || null,
    role: employee.role,
    status: employee.status,
  };
}

function taskToRow(task: TaskForm) {
  return {
    project_id: task.projectId,
    name: task.name.trim(),
    type: task.type,
    complexity: task.type === 'Non-Measurable' ? task.complexity ?? null : null,
    weightage: Number(task.weightage) || 0,
    target_count:
      task.type === 'Measurable' && task.targetCount !== 'N/A' && task.targetCount !== undefined
        ? Number(task.targetCount)
        : null,
    target_time_count:
      task.type === 'Measurable' &&
      task.targetTimeCount !== 'N/A' &&
      task.targetTimeCount !== undefined
        ? Number(task.targetTimeCount)
        : null,
    status: task.status,
  };
}

function taskToLegacyRow(task: TaskForm) {
  const row = taskToRow(task);
  const { complexity, ...legacyRow } = row;
  void complexity;
  return legacyRow;
}

function assignmentSnapshotForTask(task: Task) {
  return {
    task_type: task.type,
    task_complexity: task.type === 'Non-Measurable' ? task.complexity ?? null : null,
    task_weightage: Number(task.weightage) || 0,
    target_count:
      task.type === 'Measurable' && task.targetCount !== 'N/A' && task.targetCount !== undefined
        ? Number(task.targetCount)
        : null,
    target_time_count:
      task.type === 'Measurable' &&
      task.targetTimeCount !== 'N/A' &&
      task.targetTimeCount !== undefined
        ? Number(task.targetTimeCount)
        : null,
  };
}

function assignmentSnapshotForTaskRow(row: ReturnType<typeof taskToRow>): AssignmentSnapshotRow {
  return {
    task_type: row.type,
    task_complexity: row.complexity,
    task_weightage: row.weightage,
    target_count: row.target_count,
    target_time_count: row.target_time_count,
  };
}

function assignmentSnapshotFromRow(row: TaskAssignmentRow): AssignmentSnapshotRow {
  return {
    task_type: row.task_type,
    task_complexity: row.task_complexity,
    task_weightage: row.task_weightage,
    target_count: row.target_count,
    target_time_count: row.target_time_count,
  };
}

function assignmentInsertRow(
  assignment: TaskAssignmentRow,
  startDate: string,
  endDate: string,
  snapshot: AssignmentSnapshotRow,
) {
  return {
    employee_id: assignment.employee_id,
    project_id: assignment.project_id,
    task_id: assignment.task_id,
    duration: assignment.duration,
    start_date: startDate,
    end_date: endDate,
    status: assignment.status,
    ...snapshot,
  };
}

function isFixedOffDay(date: string) {
  const value = new Date(date + 'T00:00:00');
  const dayOfWeek = value.getDay();
  if (dayOfWeek === 0) return true;
  if (dayOfWeek !== 6) return false;
  return Math.ceil(value.getDate() / 7) === 2 || Math.ceil(value.getDate() / 7) === 4;
}

function getAssignmentDates(date: string, duration: 'Daily' | 'Weekly' | 'Monthly') {
  if (duration === 'Weekly') {
    return { startDate: date, endDate: addDaysISO(date, 6), dbDuration: 'Week' as const };
  }

  if (duration === 'Monthly') {
    return { startDate: date, endDate: monthEndISO(date), dbDuration: 'Month' as const };
  }

  return { startDate: date, endDate: date, dbDuration: 'Day' as const };
}

function getErrorMessage(error: unknown) {
  if (error instanceof Error) return error.message;
  if (typeof error === 'object' && error && 'message' in error) {
    return String((error as { message: unknown }).message);
  }
  return 'Something went wrong while connecting to Supabase.';
}

async function invokeEmployeeAdmin(body: Record<string, unknown>) {
  const { data, error } = await supabase.functions.invoke('employee-admin', { body });

  if (!error) return data;

  const context = (error as { context?: unknown }).context;
  if (context instanceof Response) {
    try {
      const payload = await context.json();
      if (payload?.error) throw new Error(String(payload.error));
    } catch (payloadError) {
      if (payloadError instanceof Error) throw payloadError;
    }
  }

  throw error;
}

function isMissingColumnError(error: unknown) {
  if (!error || typeof error !== 'object') return false;
  const details = JSON.stringify(error).toLowerCase();
  return details.includes('column') && (
    details.includes('complexity') ||
    details.includes('task_type') ||
    details.includes('task_complexity') ||
    details.includes('task_weightage') ||
    details.includes('target_count') ||
    details.includes('target_time_count')
  );
}

async function updateTaskAssignmentSnapshots(
  taskId: string,
  snapshot: AssignmentSnapshotRow,
  scope?: { startDate: string; endDate?: string },
) {
  if (!scope) {
    const { error } = await supabase
      .from('task_assignments')
      .update(snapshot)
      .eq('task_id', taskId);

    if (error && !isMissingColumnError(error)) throw error;
    return;
  }

  if (scope.endDate && scope.endDate < scope.startDate) {
    throw new Error('Previous target end date cannot be before the start date.');
  }

  let scopedQuery = supabase
    .from('task_assignments')
    .select('*')
    .eq('task_id', taskId)
    .gte('end_date', scope.startDate);

  if (scope.endDate) {
    scopedQuery = scopedQuery.lte('start_date', scope.endDate);
  }

  const { data, error } = await scopedQuery;
  if (error) {
    if (!isMissingColumnError(error)) throw error;
    return;
  }

  const assignments = ((data || []) as TaskAssignmentRow[]).filter((assignment) => {
    if (assignment.end_date < scope.startDate) return false;
    if (scope.endDate && assignment.start_date > scope.endDate) return false;
    return true;
  });

  for (const assignment of assignments) {
    const updateStart = assignment.start_date > scope.startDate ? assignment.start_date : scope.startDate;
    const scopedEnd = scope.endDate ?? assignment.end_date;
    const updateEnd = assignment.end_date < scopedEnd ? assignment.end_date : scopedEnd;
    const previousSnapshot = assignmentSnapshotFromRow(assignment);
    const inserts: ReturnType<typeof assignmentInsertRow>[] = [];

    if (assignment.start_date < updateStart) {
      inserts.push(
        assignmentInsertRow(assignment, assignment.start_date, addDaysISO(updateStart, -1), previousSnapshot),
      );
    }

    if (updateEnd < assignment.end_date) {
      inserts.push(
        assignmentInsertRow(assignment, addDaysISO(updateEnd, 1), assignment.end_date, previousSnapshot),
      );
    }

    const { error: updateError } = await supabase
      .from('task_assignments')
      .update({
        start_date: updateStart,
        end_date: updateEnd,
        ...snapshot,
      })
      .eq('id', assignment.id);

    if (updateError) {
      if (!isMissingColumnError(updateError)) throw updateError;
      return;
    }

    if (inserts.length > 0) {
      const { error: insertError } = await supabase
        .from('task_assignments')
        .upsert(inserts, { onConflict: 'employee_id,task_id,start_date' });

      if (insertError) {
        if (!isMissingColumnError(insertError)) throw insertError;
        return;
      }
    }
  }
}

export function EmsDataProvider({ children }: { children: ReactNode }) {
  const { user } = useAuth();
  const [employees, setEmployees] = useState<Employee[]>([]);
  const [projects, setProjects] = useState<Project[]>([]);
  const [tasks, setTasks] = useState<Task[]>([]);
  const [attendance, setAttendance] = useState<Attendance[]>([]);
  const [taskAssignments, setTaskAssignments] = useState<TaskAssignment[]>([]);
  const [eodEntries, setEodEntries] = useState<EODEntry[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState('');
  const lastLoadedAtRef = useRef<number>(0);
  const inFlightRefreshRef = useRef<Promise<void> | null>(null);
  const CACHE_TTL_MS = 15000;
  const userId = user?.id ?? null;

  const refresh = useCallback(async (force = false) => {
    if (!userId) {
      setEmployees([]);
      setProjects([]);
      setTasks([]);
      setAttendance([]);
      setTaskAssignments([]);
      setEodEntries([]);
      setError('');
      setIsLoading(false);
      return;
    }

    if (!force && inFlightRefreshRef.current) {
      await inFlightRefreshRef.current;
      return;
    }

    if (!force && Date.now() - lastLoadedAtRef.current < CACHE_TTL_MS) {
      return;
    }

    const run = async () => {
      setIsLoading(true);
      setError('');

      try {
        const [
          employeesResult,
          projectsResult,
          tasksResult,
          attendanceResult,
          assignmentsResult,
          eodResult,
        ] = await Promise.all([
          supabase.from('profiles').select('*').order('name').range(0, 9999),
          supabase.from('projects').select('*').order('name').range(0, 9999),
          supabase.from('tasks').select('*').order('name').range(0, 9999),
          supabase.from('attendance').select('*').order('date', { ascending: false }).range(0, 9999),
          supabase.from('task_assignments').select('*').order('start_date', { ascending: false }).range(0, 9999),
          supabase.from('eod_entries').select('*').order('date', { ascending: false }).range(0, 9999),
        ]);

        if (employeesResult.error) throw employeesResult.error;
        if (projectsResult.error) throw projectsResult.error;
        if (tasksResult.error) throw tasksResult.error;
        if (attendanceResult.error) throw attendanceResult.error;
        if (assignmentsResult.error) throw assignmentsResult.error;
        if (eodResult.error) throw eodResult.error;

        setEmployees(((employeesResult.data || []) as ProfileRow[]).map(toEmployee));
        setProjects(((projectsResult.data || []) as ProjectRow[]).map(toProject));
        setTasks(((tasksResult.data || []) as TaskRow[]).map(toTask));
        setAttendance(((attendanceResult.data || []) as AttendanceRow[]).map(toAttendance));
        setTaskAssignments(
          ((assignmentsResult.data || []) as TaskAssignmentRow[]).map(toTaskAssignment),
        );
        setEodEntries(((eodResult.data || []) as EODEntryRow[]).map(toEODEntry));
        lastLoadedAtRef.current = Date.now();
      } catch (err) {
        setError(getErrorMessage(err));
      } finally {
        setIsLoading(false);
      }
    };

    inFlightRefreshRef.current = run();
    await inFlightRefreshRef.current;
    inFlightRefreshRef.current = null;
  }, [userId]);

  useEffect(() => {
    lastLoadedAtRef.current = 0;
    void refresh(true);
  }, [refresh]);

  const saveEmployee = useCallback(
    async (employee: EmployeeForm, id?: string, password?: string) => {
      const row = employeeToRow(employee);

      if (!row.name || !row.employee_code || !row.email) {
        throw new Error('Name, employee code, and email are required.');
      }

      if (!id) {
        if (!password || password.length < 6) {
          throw new Error('Initial password must be at least 6 characters.');
        }

        await invokeEmployeeAdmin({ action: 'create', employee: row, password });
        await refresh(true);
        return;
      }

      const currentEmployee = employees.find((item) => item.id === id);
      await invokeEmployeeAdmin({
        action: 'update',
        employeeId: id,
        authUserId: currentEmployee?.authUserId,
        employee: row,
        ...(password ? { password } : {}),
      });

      await refresh(true);
    },
    [employees, refresh],
  );

  const deleteEmployee = useCallback(
    async (employee: Employee) => {
      await invokeEmployeeAdmin({
        action: 'delete',
        employeeId: employee.id,
        authUserId: employee.authUserId,
      });
      await refresh(true);
    },
    [refresh],
  );

  const saveProject = useCallback(
    async (project: ProjectForm, id?: string) => {
      const row = {
        name: project.name.trim(),
        project_link: project.link?.trim() || null,
        status: project.status,
      };

      if (!row.name) {
        throw new Error('Project name is required.');
      }

      const query = id
        ? supabase.from('projects').update(row).eq('id', id)
        : supabase.from('projects').insert(row);

      const { error: queryError } = await query;
      if (queryError) throw queryError;
      await refresh(true);
    },
    [refresh],
  );

  const deleteProject = useCallback(
    async (id: string) => {
      const { error: queryError } = await supabase.from('projects').delete().eq('id', id);
      if (queryError) throw queryError;
      await refresh(true);
    },
    [refresh],
  );

  const saveTask = useCallback(
    async (task: TaskForm, id?: string, options?: TaskSaveOptions) => {
      const row = taskToRow(task);

      if (!row.project_id || !row.name) {
        throw new Error('Project and task name are required.');
      }

      const query = id
        ? supabase.from('tasks').update(row).eq('id', id)
        : supabase.from('tasks').insert(row);

      const { error: queryError } = await query;
      if (queryError) {
        if (!isMissingColumnError(queryError)) throw queryError;

        const legacyRow = taskToLegacyRow(task);
        const fallbackQuery = id
          ? supabase.from('tasks').update(legacyRow).eq('id', id)
          : supabase.from('tasks').insert(legacyRow);
        const { error: fallbackError } = await fallbackQuery;
        if (fallbackError) throw fallbackError;
      }

      if (id) {
        const assignmentSnapshot = assignmentSnapshotForTaskRow(row);

        if (options?.applyToPreviousTargets && options.previousTargetMode === 'range') {
          if (!options.previousTargetStartDate) {
            throw new Error('Select a start date for the previous target update range.');
          }

          await updateTaskAssignmentSnapshots(id, assignmentSnapshot, {
            startDate: options.previousTargetStartDate,
            endDate: options.previousTargetEndDate || options.previousTargetStartDate,
          });
        } else if (options?.applyToPreviousTargets) {
          await updateTaskAssignmentSnapshots(id, assignmentSnapshot);
        } else {
          await updateTaskAssignmentSnapshots(id, assignmentSnapshot, { startDate: todayISO() });
        }
      }

      await refresh(true);
    },
    [refresh],
  );

  const deleteTask = useCallback(
    async (id: string) => {
      const { error: queryError } = await supabase.from('tasks').delete().eq('id', id);
      if (queryError) throw queryError;
      await refresh(true);
    },
    [refresh],
  );

  const upsertAttendance = useCallback(
    async (records: Omit<Attendance, 'id'>[]) => {
      if (records.length === 0) return;

      const rows = records.map((record) => ({
        employee_id: record.employeeId,
        date: record.date,
        status: record.status,
        half_day_type: record.status === 'Half Day' ? record.halfDayType : null,
      }));

      const { error: queryError } = await supabase
        .from('attendance')
        .upsert(rows, { onConflict: 'employee_id,date' });

      if (queryError) throw queryError;
      await refresh(true);
    },
    [refresh],
  );

  const assignTasks = useCallback(
    async (
      employeeIds: string[],
      taskIds: string[],
      date: string,
      duration: 'Daily' | 'Weekly' | 'Monthly',
    ) => {
      if (employeeIds.length === 0 || taskIds.length === 0) {
        throw new Error('Select at least one employee and one task.');
      }

      const unavailableEmployees = employeeIds.filter((employeeId) => {
        const record = attendance.find((item) => item.employeeId === employeeId && item.date === date);
        return isFixedOffDay(date) || record?.status === 'Absent' || record?.status === 'On Leave';
      });

      if (unavailableEmployees.length > 0) {
        const names = unavailableEmployees
          .map((employeeId) => employees.find((employee) => employee.id === employeeId)?.name || 'Selected employee')
          .join(', ');
        throw new Error('Cannot assign tasks on absent, leave, holiday, or off days: ' + names);
      }

      const uniqueTaskIds = Array.from(new Set(taskIds));
      const overloadedEmployees = employeeIds.filter((employeeId) => {
        const existingTaskIds = new Set(
          taskAssignments
            .filter((assignment) =>
              assignment.employeeId === employeeId &&
              assignment.status === 'Active' &&
              date >= assignment.startDate &&
              date <= assignment.endDate,
            )
            .map((assignment) => assignment.taskId),
        );
        uniqueTaskIds.forEach((taskId) => existingTaskIds.add(taskId));
        return existingTaskIds.size > 3;
      });

      if (overloadedEmployees.length > 0) {
        const names = overloadedEmployees
          .map((employeeId) => employees.find((employee) => employee.id === employeeId)?.name || 'Selected employee')
          .join(', ');
        throw new Error('Each employee can have a maximum of 3 tasks per day: ' + names);
      }

      const assignmentDates = getAssignmentDates(date, duration);
      const rows = employeeIds.flatMap((employeeId) =>
        uniqueTaskIds.map((taskId) => {
          const task = tasks.find((item) => item.id === taskId);
          if (!task) throw new Error('One or more selected tasks no longer exist.');
          const project = projects.find((item) => item.id === task.projectId);
          if (!project || project.status !== 'Active') {
            throw new Error('Tasks under inactive projects cannot be assigned.');
          }

          return {
            employee_id: employeeId,
            project_id: task.projectId,
            task_id: taskId,
            duration: assignmentDates.dbDuration,
            start_date: assignmentDates.startDate,
            end_date: assignmentDates.endDate,
            status: 'Active' as const,
            ...assignmentSnapshotForTask(task),
          };
        }),
      );

      const { error: queryError } = await supabase
        .from('task_assignments')
        .upsert(rows, { onConflict: 'employee_id,task_id,start_date' });

      if (queryError) {
        if (!isMissingColumnError(queryError)) throw queryError;

        const legacyRows = rows.map(({ task_type, task_complexity, task_weightage, target_count, target_time_count, ...row }) => {
          void task_type;
          void task_complexity;
          void task_weightage;
          void target_count;
          void target_time_count;
          return row;
        });
        const { error: fallbackError } = await supabase
          .from('task_assignments')
          .upsert(legacyRows, { onConflict: 'employee_id,task_id,start_date' });
        if (fallbackError) throw fallbackError;
      }
      await refresh(true);
    },
    [attendance, employees, projects, refresh, taskAssignments, tasks],
  );

  const repeatAssignments = useCallback(
    async (sourceDate: string, targetDate: string) => {
      const sourceAssignments = taskAssignments.filter(
        (assignment) =>
          assignment.status === 'Active' &&
          sourceDate >= assignment.startDate &&
          sourceDate <= assignment.endDate,
      );

      const uniqueSourceAssignments = Array.from(
        new Map(
          sourceAssignments.map((assignment) => [assignment.employeeId + ':' + assignment.taskId, assignment]),
        ).values(),
      );

      if (uniqueSourceAssignments.length === 0) return 0;

      if (isFixedOffDay(targetDate)) {
        throw new Error('Cannot repeat assignments to a holiday or off day.');
      }

      const unavailableAssignments = uniqueSourceAssignments.filter((assignment) => {
        const record = attendance.find((item) => item.employeeId === assignment.employeeId && item.date === targetDate);
        return record?.status === 'Absent' || record?.status === 'On Leave';
      });

      if (unavailableAssignments.length > 0) {
        const names = unavailableAssignments
          .map((assignment) => employees.find((employee) => employee.id === assignment.employeeId)?.name || 'Selected employee')
          .filter((name, index, list) => list.indexOf(name) === index)
          .join(', ');
        throw new Error('Cannot repeat assignments for absent, leave, holiday, or off days: ' + names);
      }

      const overloadedEmployees = Array.from(new Set(uniqueSourceAssignments.map((assignment) => assignment.employeeId)))
        .filter((employeeId) => {
          const sourceTaskIds = uniqueSourceAssignments
            .filter((assignment) => assignment.employeeId === employeeId)
            .map((assignment) => assignment.taskId);
          const targetTaskIds = taskAssignments
            .filter((assignment) =>
              assignment.employeeId === employeeId &&
              assignment.status === 'Active' &&
              targetDate >= assignment.startDate &&
              targetDate <= assignment.endDate,
            )
            .map((assignment) => assignment.taskId);
          return new Set([...sourceTaskIds, ...targetTaskIds]).size > 3;
        });

      if (overloadedEmployees.length > 0) {
        const names = overloadedEmployees
          .map((employeeId) => employees.find((employee) => employee.id === employeeId)?.name || 'Selected employee')
          .join(', ');
        throw new Error('Each employee can have a maximum of 3 tasks per day: ' + names);
      }

      const rows = uniqueSourceAssignments.map((assignment) => {
        const task = tasks.find((item) => item.id === assignment.taskId);
        const snapshot = task ? assignmentSnapshotForTask(task) : {
          task_type: null,
          task_complexity: null,
          task_weightage: null,
          target_count: null,
          target_time_count: null,
        };
        return {
          employee_id: assignment.employeeId,
          project_id: assignment.projectId,
          task_id: assignment.taskId,
          duration: 'Day' as const,
          start_date: targetDate,
          end_date: targetDate,
          status: 'Active' as const,
          task_type: assignment.taskType ?? snapshot.task_type,
          task_complexity: assignment.taskComplexity ?? snapshot.task_complexity,
          task_weightage: assignment.taskWeightage ?? snapshot.task_weightage,
          target_count: assignment.targetCount ?? snapshot.target_count,
          target_time_count: assignment.targetTimeCount ?? snapshot.target_time_count,
        };
      });

      const { error: queryError } = await supabase
        .from('task_assignments')
        .upsert(rows, { onConflict: 'employee_id,task_id,start_date' });

      if (queryError) {
        if (!isMissingColumnError(queryError)) throw queryError;

        const legacyRows = rows.map(({ task_type, task_complexity, task_weightage, target_count, target_time_count, ...row }) => {
          void task_type;
          void task_complexity;
          void task_weightage;
          void target_count;
          void target_time_count;
          return row;
        });
        const { error: fallbackError } = await supabase
          .from('task_assignments')
          .upsert(legacyRows, { onConflict: 'employee_id,task_id,start_date' });
        if (fallbackError) throw fallbackError;
      }
      await refresh(true);
      return rows.length;
    },
    [attendance, employees, refresh, taskAssignments, tasks],
  );

  const replaceEmployeeAssignmentsForDate = useCallback(
    async (employeeId: string, date: string, taskIds: string[]) => {
      const { error: deleteError } = await supabase
        .from('task_assignments')
        .delete()
        .eq('employee_id', employeeId)
        .lte('start_date', date)
        .gte('end_date', date);

      if (deleteError) throw deleteError;

      const uniqueTaskIds = Array.from(new Set(taskIds));
      if (uniqueTaskIds.length > 3) {
        throw new Error('Each employee can have a maximum of 3 tasks per day.');
      }

      if (uniqueTaskIds.length > 0) {
        await assignTasks([employeeId], uniqueTaskIds, date, 'Daily');
        return;
      }

      await refresh(true);
    },
    [assignTasks, refresh],
  );

  const deleteTaskAssignment = useCallback(
    async (assignmentId: string) => {
      const { error: queryError } = await supabase
        .from('task_assignments')
        .delete()
        .eq('id', assignmentId);

      if (queryError) throw queryError;
      await refresh(true);
    },
    [refresh],
  );

  const submitEODEntries = useCallback(
    async (employeeId: string, date: string, entries: EODSubmission[]) => {
      if (entries.length === 0) {
        throw new Error('Enter time spent for at least one assigned task.');
      }

      const attendanceRecord = attendance.find((item) => item.employeeId === employeeId && item.date === date);
      if (isFixedOffDay(date) || attendanceRecord?.status === 'Absent' || attendanceRecord?.status === 'On Leave') {
        throw new Error('EOD cannot be submitted for absent, leave, holiday, or off days.');
      }

      const rows = entries.map((entry) => ({
        employee_id: employeeId,
        date,
        project_id: entry.projectId,
        task_id: entry.taskId,
        assignment_id: entry.assignmentId || null,
        time_spent: entry.timeSpent,
        count: entry.count ?? null,
        time_count: entry.timeCount ?? null,
        comment: entry.comment,
        productivity: entry.productivity ?? null,
        status: 'Submitted' as const,
        is_locked: false,
      }));

      const { error: queryError } = await supabase
        .from('eod_entries')
        .upsert(rows, { onConflict: 'employee_id,date,task_id' });

      if (queryError) throw queryError;
      await refresh(true);
    },
    [attendance, refresh],
  );

  const importPerformanceData = useCallback(
    async (rows: PerformanceImportRow[]) => {
      if (rows.length === 0) return { imported: 0, skipped: 0 };

      const employeeByCode = new Map(
        employees
          .filter((employee) => employee.status === 'Active')
          .map((employee) => [employee.employeeCode.trim().toLowerCase(), employee]),
      );

      const importedRows: Array<{
        employee_id: string;
        date: string;
        project_id: string;
        task_id: string;
        assignment_id: string | null;
        time_spent: number;
        count: number | null;
        time_count: number | null;
        comment: string;
        productivity: number | null;
        status: 'Submitted';
        is_locked: boolean;
      }> = [];

      let skipped = 0;

      rows.forEach((row) => {
        const employee = employeeByCode.get(row.employeeCode.trim().toLowerCase());
        if (!employee) {
          skipped += 1;
          return;
        }

        const date = row.date;
        row.entries.forEach((entry) => {
          const taskName = entry.taskName.trim();
          if (!taskName || entry.timeSpent <= 0) return;

          const assignment = taskAssignments.find((item) =>
            item.employeeId === employee.id &&
            item.status === 'Active' &&
            date >= item.startDate &&
            date <= item.endDate &&
            (tasks.find((task) => task.id === item.taskId)?.name || '').trim().toLowerCase() === taskName.toLowerCase(),
          );

          if (!assignment) {
            skipped += 1;
            return;
          }

          importedRows.push({
            employee_id: employee.id,
            date,
            project_id: assignment.projectId,
            task_id: assignment.taskId,
            assignment_id: assignment.id,
            time_spent: entry.timeSpent,
            count: entry.taskType === 'Measurable' ? entry.count : null,
            time_count: entry.taskType === 'Measurable' ? entry.timeCount : null,
            comment: '',
            productivity: null,
            status: 'Submitted',
            is_locked: false,
          });
        });
      });

      if (importedRows.length === 0) return { imported: 0, skipped };

      const { error: upsertError } = await supabase
        .from('eod_entries')
        .upsert(importedRows, { onConflict: 'employee_id,date,task_id' });

      if (upsertError) throw upsertError;
      await refresh(true);
      return { imported: importedRows.length, skipped };
    },
    [employees, refresh, taskAssignments, tasks],
  );

  const correctEODEntry = useCallback(
    async (payload: EODCorrectionInput) => {
      const assignment = taskAssignments.find((item) =>
        item.employeeId === payload.employeeId &&
        item.taskId === payload.taskId &&
        item.status === 'Active' &&
        payload.date >= item.startDate &&
        payload.date <= item.endDate,
      );

      const task = tasks.find((item) => item.id === payload.taskId);
      if (!task) throw new Error('Selected task not found.');

      // If corrected task already has a row for the same employee/date, merge into it and
      // remove the source row to maintain single row per employee/date/task.
      const { data: conflictRows, error: conflictQueryError } = await supabase
        .from('eod_entries')
        .select('id,time_spent,count,time_count,comment')
        .eq('employee_id', payload.employeeId)
        .eq('date', payload.date)
        .eq('task_id', payload.taskId)
        .neq('id', payload.entryId)
        .limit(1);

      if (conflictQueryError) throw conflictQueryError;
      const conflictRow = conflictRows?.[0];

      if (conflictRow) {
        const mergedTimeSpent = Number(payload.timeSpent) || 0;
        const mergedCount = payload.count ?? null;
        const mergedTimeCount = payload.timeCount ?? null;
        const mergedComment = payload.comment ?? '';

        const { error: conflictUpdateError } = await supabase
          .from('eod_entries')
          .update({
            project_id: task.projectId,
            assignment_id: assignment?.id ?? null,
            time_spent: mergedTimeSpent,
            count: mergedCount,
            time_count: mergedTimeCount,
            comment: mergedComment,
            productivity: null,
            status: 'Submitted',
          })
          .eq('id', conflictRow.id);

        if (conflictUpdateError) throw conflictUpdateError;

        const { error: deleteSourceError } = await supabase
          .from('eod_entries')
          .delete()
          .eq('id', payload.entryId)
          .eq('employee_id', payload.employeeId)
          .eq('date', payload.date);

        if (deleteSourceError) throw deleteSourceError;
        await refresh(true);
        return;
      }

      const updateRow = {
        task_id: payload.taskId,
        project_id: assignment?.projectId ?? task.projectId,
        assignment_id: assignment?.id ?? null,
        time_spent: payload.timeSpent,
        count: payload.count ?? null,
        time_count: payload.timeCount ?? null,
        comment: payload.comment ?? '',
        productivity: null,
        status: 'Submitted' as const,
      };

      const { error: updateError } = await supabase
        .from('eod_entries')
        .update(updateRow)
        .eq('id', payload.entryId)
        .eq('employee_id', payload.employeeId)
        .eq('date', payload.date);

      if (updateError) throw updateError;
      await refresh(true);
    },
    [refresh, taskAssignments, tasks],
  );

  const value = useMemo(
    () => ({
      employees,
      projects,
      tasks,
      attendance,
      taskAssignments,
      eodEntries,
      isLoading,
      error,
      refresh,
      saveEmployee,
      deleteEmployee,
      saveProject,
      deleteProject,
      saveTask,
      deleteTask,
      upsertAttendance,
      assignTasks,
      repeatAssignments,
      replaceEmployeeAssignmentsForDate,
      deleteTaskAssignment,
      submitEODEntries,
      correctEODEntry,
      importPerformanceData,
    }),
    [
      employees,
      projects,
      tasks,
      attendance,
      taskAssignments,
      eodEntries,
      isLoading,
      error,
      refresh,
      saveEmployee,
      deleteEmployee,
      saveProject,
      deleteProject,
      saveTask,
      deleteTask,
      upsertAttendance,
      assignTasks,
      repeatAssignments,
      replaceEmployeeAssignmentsForDate,
      deleteTaskAssignment,
      submitEODEntries,
      correctEODEntry,
      importPerformanceData,
    ],
  );

  return <EmsDataContext.Provider value={value}>{children}</EmsDataContext.Provider>;
}

export function useEmsData() {
  const context = useContext(EmsDataContext);
  if (!context) {
    throw new Error('useEmsData must be used within an EmsDataProvider');
  }
  return context;
}
