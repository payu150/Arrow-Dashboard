export interface Employee {
  id: string;
  authUserId?: string | null;
  name: string;
  employeeCode: string;
  email: string;
  jobRole?: string;
  role: 'Admin' | 'Employee';
  status: 'Active' | 'Inactive';
}

export interface Project {
  id: string;
  name: string;
  link?: string | null;
  status: 'Active' | 'Inactive';
}

export interface Task {
  id: string;
  projectId: string;
  name: string;
  type: 'Measurable' | 'Non-Measurable';
  complexity?: 'Low' | 'Medium' | 'High' | null;
  weightage: number;
  targetCount?: number | 'N/A';
  targetTimeCount?: number | 'N/A';
  status: 'Active' | 'Inactive';
}

export interface Attendance {
  id: string;
  employeeId: string;
  date: string;
  status: 'Present' | 'Absent' | 'Half Day' | 'On Leave' | 'Not Marked';
  halfDayType?: 'First Half' | 'Second Half';
}

export interface TaskAssignment {
  id: string;
  employeeId: string;
  projectId: string;
  taskId: string;
  duration: 'Day' | 'Week' | 'Month' | 'Custom';
  startDate: string;
  endDate: string;
  status: 'Active' | 'Completed';
  taskType?: 'Measurable' | 'Non-Measurable';
  taskComplexity?: 'Low' | 'Medium' | 'High' | null;
  taskWeightage?: number | null;
  targetCount?: number | null;
  targetTimeCount?: number | null;
}

export interface EODEntry {
  id: string;
  employeeId: string;
  date: string;
  projectId: string;
  taskId: string;
  assignmentId?: string | null;
  timeSpent: number;
  count?: number;
  timeCount?: number | null;
  comment: string;
  productivity?: number | null;
  status: 'Submitted' | 'Missing';
  isLocked: boolean;
  createdAt?: string;
}

export const mockEmployees: Employee[] = [
  { id: '1', name: 'John Doe', employeeCode: 'EMP001', email: 'john@company.com', role: 'Admin', status: 'Active' },
  { id: '2', name: 'Jane Smith', employeeCode: 'EMP002', email: 'jane@company.com', role: 'Employee', status: 'Active' },
  { id: '3', name: 'Mike Johnson', employeeCode: 'EMP003', email: 'mike@company.com', role: 'Employee', status: 'Active' },
  { id: '4', name: 'Sarah Williams', employeeCode: 'EMP004', email: 'sarah@company.com', role: 'Employee', status: 'Active' },
  { id: '5', name: 'Tom Brown', employeeCode: 'EMP005', email: 'tom@company.com', role: 'Employee', status: 'Inactive' },
];

export const mockProjects: Project[] = [
  { id: '1', name: 'Website Redesign', status: 'Active' },
  { id: '2', name: 'Mobile App Development', status: 'Active' },
  { id: '3', name: 'Data Migration', status: 'Active' },
  { id: '4', name: 'Legacy System', status: 'Inactive' },
];

export const mockTasks: Task[] = [
  { id: '1', projectId: '1', name: 'UI Design', type: 'Non-Measurable', weightage: 30, targetCount: 'N/A', targetTimeCount: 'N/A', status: 'Active' },
  { id: '2', projectId: '1', name: 'Code Review', type: 'Measurable', weightage: 25, targetCount: 10, targetTimeCount: 240, status: 'Active' },
  { id: '3', projectId: '2', name: 'Feature Development', type: 'Measurable', weightage: 40, targetCount: 5, targetTimeCount: 300, status: 'Active' },
  { id: '4', projectId: '2', name: 'Testing', type: 'Measurable', weightage: 20, targetCount: 20, targetTimeCount: 180, status: 'Active' },
  { id: '5', projectId: '3', name: 'Database Setup', type: 'Non-Measurable', weightage: 35, targetCount: 'N/A', targetTimeCount: 'N/A', status: 'Active' },
];

export const mockAttendance: Attendance[] = [
  { id: '1', employeeId: '2', date: '2026-04-16', status: 'Present' },
  { id: '2', employeeId: '3', date: '2026-04-16', status: 'Present' },
  { id: '3', employeeId: '4', date: '2026-04-16', status: 'Absent' },
  { id: '4', employeeId: '2', date: '2026-04-15', status: 'Present' },
  { id: '5', employeeId: '3', date: '2026-04-15', status: 'Half Day', halfDayType: 'First Half' },
  { id: '6', employeeId: '4', date: '2026-04-15', status: 'On Leave' },
  { id: '7', employeeId: '2', date: '2026-04-14', status: 'Present' },
  { id: '8', employeeId: '3', date: '2026-04-14', status: 'Half Day', halfDayType: 'Second Half' },
];

export const mockTaskAssignments: TaskAssignment[] = [
  // Week-long assignments
  { id: '1', employeeId: '2', projectId: '1', taskId: '1', duration: 'Week', startDate: '2026-04-14', endDate: '2026-04-20', status: 'Active' },
  { id: '2', employeeId: '2', projectId: '1', taskId: '2', duration: 'Week', startDate: '2026-04-14', endDate: '2026-04-20', status: 'Active' },
  { id: '3', employeeId: '3', projectId: '2', taskId: '3', duration: 'Month', startDate: '2026-04-01', endDate: '2026-04-30', status: 'Active' },
  { id: '4', employeeId: '4', projectId: '3', taskId: '5', duration: 'Day', startDate: '2026-04-16', endDate: '2026-04-16', status: 'Active' },

  // Yesterday's assignments (2026-04-17)
  { id: '5', employeeId: '2', projectId: '1', taskId: '1', duration: 'Day', startDate: '2026-04-17', endDate: '2026-04-17', status: 'Active' },
  { id: '6', employeeId: '2', projectId: '1', taskId: '2', duration: 'Day', startDate: '2026-04-17', endDate: '2026-04-17', status: 'Active' },
  { id: '7', employeeId: '3', projectId: '2', taskId: '3', duration: 'Day', startDate: '2026-04-17', endDate: '2026-04-17', status: 'Active' },
  { id: '8', employeeId: '3', projectId: '2', taskId: '4', duration: 'Day', startDate: '2026-04-17', endDate: '2026-04-17', status: 'Active' },
  { id: '9', employeeId: '4', projectId: '3', taskId: '5', duration: 'Day', startDate: '2026-04-17', endDate: '2026-04-17', status: 'Active' },

  // Today's assignments (2026-04-18)
  { id: '10', employeeId: '2', projectId: '1', taskId: '1', duration: 'Day', startDate: '2026-04-18', endDate: '2026-04-18', status: 'Active' },
  { id: '11', employeeId: '2', projectId: '1', taskId: '2', duration: 'Day', startDate: '2026-04-18', endDate: '2026-04-18', status: 'Active' },
  { id: '12', employeeId: '3', projectId: '2', taskId: '3', duration: 'Day', startDate: '2026-04-18', endDate: '2026-04-18', status: 'Active' },
  { id: '13', employeeId: '4', projectId: '3', taskId: '5', duration: 'Day', startDate: '2026-04-18', endDate: '2026-04-18', status: 'Active' },
];

export const mockEODEntries: EODEntry[] = [
  { id: '1', employeeId: '2', date: '2026-04-15', projectId: '1', taskId: '1', timeSpent: 8, comment: 'Completed design mockups', status: 'Submitted', isLocked: false },
  { id: '2', employeeId: '2', date: '2026-04-15', projectId: '1', taskId: '2', timeSpent: 4, count: 8, comment: 'Reviewed PRs', status: 'Submitted', isLocked: false },
  { id: '3', employeeId: '3', date: '2026-04-15', projectId: '2', taskId: '3', timeSpent: 7, count: 3, comment: 'Developed new features', status: 'Submitted', isLocked: false },
  { id: '4', employeeId: '2', date: '2026-04-16', projectId: '1', taskId: '1', timeSpent: 6, comment: 'Working on components', status: 'Submitted', isLocked: false },
];
