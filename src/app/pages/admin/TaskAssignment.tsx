import { useMemo, useState } from 'react';
import { Card, CardContent } from '../../components/ui/card';
import { Badge } from '../../components/ui/badge';
import { Button } from '../../components/ui/button';
import { Modal } from '../../components/ui/Modal';
import {
  Plus,
  Trash2,
  Copy,
  UserCheck,
  Save,
  Edit2,
} from 'lucide-react';
import { useEmsData } from '../../context/EmsDataContext';
import { addDaysISO, isDateInRange, todayISO } from '../../lib/dates';
import { toast } from 'sonner';

interface EmployeeRow {
  employeeId: string;
  employeeName: string;
  tasks: {
    assignmentId: string;
    projectId: string;
    projectName: string;
    taskId: string;
    taskName: string;
    taskType: 'Measurable' | 'Non-Measurable';
  }[];
  isEditing: boolean;
}

export default function TaskAllocation() {
  const today = todayISO();
  const {
    employees,
    projects,
    tasks,
    taskAssignments,
    isLoading,
    error,
    assignTasks,
    repeatAssignments,
    replaceEmployeeAssignmentsForDate,
    deleteTaskAssignment,
  } = useEmsData();

  const [isAssignModalOpen, setIsAssignModalOpen] = useState(false);
  const [dateFilter, setDateFilter] = useState(today);
  const [taskFilter, setTaskFilter] = useState('');
  const [selectedEmployees, setSelectedEmployees] = useState<string[]>([]);
  const [selectedTasks, setSelectedTasks] = useState<string[]>([]);
  const [assignmentDate, setAssignmentDate] = useState(today);
  const [assignmentType, setAssignmentType] = useState<'Daily' | 'Weekly' | 'Monthly'>('Daily');
  const [editingEmployee, setEditingEmployee] = useState<string | null>(null);
  const [editSelectedTasks, setEditSelectedTasks] = useState<string[]>([]);

  const activeEmployees = employees.filter(e => e.status === 'Active');
  const taskOptions = tasks
    .filter(t => t.status === 'Active' && projects.some(project => project.id === t.projectId && project.status === 'Active'))
    .map(task => {
      const project = projects.find(p => p.id === task.projectId);

      return {
        id: task.id,
        label: `${project?.name || 'Unknown'} - ${task.name}`,
        projectId: task.projectId,
        projectName: project?.name || 'Unknown',
        taskName: task.name,
        taskType: task.type,
      };
    });

  const existingTaskCountByEmployee = useMemo(() => {
    const counts = new Map<string, number>();
    activeEmployees.forEach((employee) => {
      const taskIds = new Set(
        taskAssignments
          .filter((assignment) =>
            assignment.employeeId === employee.id &&
            assignment.status === 'Active' &&
            isDateInRange(assignmentDate, assignment.startDate, assignment.endDate),
          )
          .map((assignment) => assignment.taskId),
      );
      counts.set(employee.id, taskIds.size);
    });
    return counts;
  }, [activeEmployees, assignmentDate, taskAssignments]);

  const selectedAssignmentCount = selectedEmployees.length * selectedTasks.length;
  const selectedEmployeesOverLimit = selectedEmployees.filter((employeeId) => {
    const existingTaskIds = new Set(
      taskAssignments
        .filter((assignment) =>
          assignment.employeeId === employeeId &&
          assignment.status === 'Active' &&
          isDateInRange(assignmentDate, assignment.startDate, assignment.endDate),
        )
        .map((assignment) => assignment.taskId),
    );
    selectedTasks.forEach((taskId) => existingTaskIds.add(taskId));
    return existingTaskIds.size > 3;
  });

  const employeeRows: EmployeeRow[] = (() => {
    const filteredAssignments = taskAssignments.filter(a => {
      const matchesDate = isDateInRange(dateFilter, a.startDate, a.endDate);
      const matchesTask = !taskFilter || a.taskId === taskFilter;
      return matchesDate && matchesTask;
    });

    const employeeMap = new Map<string, EmployeeRow>();

    filteredAssignments.forEach(assignment => {
      const employee = employees.find(e => e.id === assignment.employeeId);
      const task = tasks.find(t => t.id === assignment.taskId);
      const project = projects.find(p => p.id === assignment.projectId);

      if (!employee || !task || !project) return;

      if (!employeeMap.has(employee.id)) {
        employeeMap.set(employee.id, {
          employeeId: employee.id,
          employeeName: employee.name,
          tasks: [],
          isEditing: editingEmployee === employee.id,
        });
      }

      employeeMap.get(employee.id)!.tasks.push({
        assignmentId: assignment.id,
        projectId: project.id,
        projectName: project.name,
        taskId: task.id,
        taskName: task.name,
        taskType: task.type,
      });
    });

    return Array.from(employeeMap.values());
  })();

  const handleBulkAssign = async () => {
    if (selectedEmployeesOverLimit.length > 0) {
      toast.error('Each employee can have a maximum of 3 tasks per day.');
      return;
    }

    try {
      await assignTasks(selectedEmployees, selectedTasks, assignmentDate, assignmentType);
      setIsAssignModalOpen(false);
      setSelectedEmployees([]);
      setSelectedTasks([]);
      setAssignmentDate(today);
      setAssignmentType('Daily');
      setDateFilter(assignmentDate);
      toast.success('Tasks assigned successfully.');
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Unable to assign tasks.');
    }
  };

  const handleRepeatPreviousDay = async () => {
    const yesterdayStr = addDaysISO(dateFilter, -1);

    try {
      const copiedCount = await repeatAssignments(yesterdayStr, dateFilter);

      if (copiedCount === 0) {
        toast.error('No assignments found for the previous day.');
        return;
      }

      toast.success(`${copiedCount} assignments copied from ${yesterdayStr} to ${dateFilter}.`);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Unable to repeat assignments.');
    }
  };

  const handleDeleteTaskAssignment = async (assignmentId: string) => {
    if (!confirm('Are you sure you want to delete this task assignment?')) return;

    try {
      await deleteTaskAssignment(assignmentId);
      toast.success('Task assignment removed.');
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Unable to remove this task.');
    }
  };

  const handleEditEmployee = (employeeId: string, currentTasks: string[]) => {
    setEditingEmployee(employeeId);
    setEditSelectedTasks(currentTasks);
  };

  const handleSaveEdit = async (employeeId: string) => {
    try {
      await replaceEmployeeAssignmentsForDate(employeeId, dateFilter, editSelectedTasks);
      setEditingEmployee(null);
      setEditSelectedTasks([]);
      toast.success('Assignments updated.');
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Unable to update assignments.');
    }
  };

  const handleCancelEdit = () => {
    setEditingEmployee(null);
    setEditSelectedTasks([]);
  };

  const toggleEditTask = (taskId: string) => {
    setEditSelectedTasks(prev =>
      prev.includes(taskId) ? prev.filter(id => id !== taskId) : [...prev, taskId]
    );
  };

  const toggleSelectedEmployee = (employeeId: string) => {
    setSelectedEmployees(prev =>
      prev.includes(employeeId) ? prev.filter(id => id !== employeeId) : [...prev, employeeId]
    );
  };

  const toggleSelectedTask = (taskId: string) => {
    setSelectedTasks(prev =>
      prev.includes(taskId) ? prev.filter(id => id !== taskId) : [...prev, taskId]
    );
  };

  const toggleAllEmployees = () => {
    setSelectedEmployees(prev =>
      prev.length === activeEmployees.length ? [] : activeEmployees.map(employee => employee.id)
    );
  };

  const toggleAllTasks = () => {
    setSelectedTasks(prev =>
      prev.length === taskOptions.length ? [] : taskOptions.map(task => task.id)
    );
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-gray-900 mb-1">Task Allocation</h1>
          <p className="text-sm text-gray-600">Assign multiple employees and multiple Project - Task items at once</p>
        </div>
        <div className="flex gap-3">
          <Button
            variant="secondary"
            onClick={handleRepeatPreviousDay}
            className="flex items-center gap-2"
          >
            <Copy className="w-4 h-4" />
            Repeat Previous Day Assignment
          </Button>
          <Button onClick={() => setIsAssignModalOpen(true)} className="flex items-center gap-2">
            <Plus className="w-4 h-4" />
            Assign Tasks
          </Button>
        </div>
      </div>

      {error && (
        <Card className="border-red-200 bg-red-50">
          <CardContent className="pt-6">
            <p className="text-sm text-red-700">{error}</p>
          </CardContent>
        </Card>
      )}

      {isLoading && (
        <Card>
          <CardContent className="pt-6">
            <p className="text-sm text-gray-600">Loading task assignments...</p>
          </CardContent>
        </Card>
      )}

      <Card>
        <CardContent className="pt-6">
          <h3 className="text-gray-900 mb-4">Filters</h3>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm text-gray-700 mb-1.5">Date</label>
              <input
                type="date"
                value={dateFilter}
                onChange={(e) => setDateFilter(e.target.value)}
                max={today}
                className="w-full px-3 py-2 bg-gray-50 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-200 focus:border-blue-400"
              />
            </div>

            <div>
              <label className="block text-sm text-gray-700 mb-1.5">Task</label>
              <select
                value={taskFilter}
                onChange={(e) => setTaskFilter(e.target.value)}
                className="w-full px-3 py-2 bg-gray-50 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-200 focus:border-blue-400"
              >
                <option value="">All Tasks</option>
                {taskOptions.map(t => (
                  <option key={t.id} value={t.id}>
                    {t.label}
                  </option>
                ))}
              </select>
            </div>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardContent className="pt-6">
          <h3 className="text-gray-900 mb-4">
            Task Assignments for {new Date(`${dateFilter}T00:00:00`).toLocaleDateString('en-US', {
              weekday: 'long',
              year: 'numeric',
              month: 'long',
              day: 'numeric',
            })}
          </h3>

          {employeeRows.length === 0 ? (
            <div className="text-center py-12">
              <UserCheck className="w-12 h-12 text-gray-400 mx-auto mb-3" />
              <p className="text-gray-600">No task assignments found for selected filters.</p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full border-collapse">
                <thead>
                  <tr className="bg-gray-50 border-b border-gray-200">
                    <th className="text-left px-4 py-3 text-sm text-gray-700">Employee Name</th>
                    <th className="text-left px-4 py-3 text-sm text-gray-700">Assigned Tasks</th>
                    <th className="text-left px-4 py-3 text-sm text-gray-700">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {employeeRows.map((row) => {
                    const isEditing = row.isEditing;

                    return (
                      <tr key={row.employeeId} className="border-b border-gray-200 hover:bg-gray-50">
                        <td className="px-4 py-3 text-sm text-gray-900">{row.employeeName}</td>
                        <td className="px-4 py-3">
                          {isEditing ? (
                            <div className="space-y-2">
                              {taskOptions.map(task => (
                                <label key={task.id} className="flex items-center gap-2 text-sm cursor-pointer">
                                  <input
                                    type="checkbox"
                                    checked={editSelectedTasks.includes(task.id)}
                                    onChange={() => toggleEditTask(task.id)}
                                    className="w-4 h-4 text-blue-600 rounded"
                                  />
                                  <span>{task.label}</span>
                                  <Badge
                                    variant={task.taskType === 'Measurable' ? 'info' : 'default'}
                                    className="text-xs"
                                  >
                                    {task.taskType}
                                  </Badge>
                                </label>
                              ))}
                            </div>
                          ) : (
                            <div className="space-y-2">
                              {row.tasks.map(task => (
                                <div key={task.assignmentId} className="flex items-center justify-between p-2 bg-gray-50 rounded border border-gray-200">
                                  <div className="flex items-center gap-2 flex-1">
                                    <span className="text-sm text-gray-900">
                                      {task.projectName} - {task.taskName}
                                    </span>
                                    <Badge
                                      variant={task.taskType === 'Measurable' ? 'info' : 'default'}
                                      className="text-xs"
                                    >
                                      {task.taskType}
                                    </Badge>
                                  </div>
                                  <button
                                    onClick={() => handleDeleteTaskAssignment(task.assignmentId)}
                                    className="ml-2 p-1 text-red-600 hover:bg-red-50 rounded transition-colors"
                                    title="Remove this task"
                                  >
                                    <Trash2 className="w-3.5 h-3.5" />
                                  </button>
                                </div>
                              ))}
                            </div>
                          )}
                        </td>
                        <td className="px-4 py-3">
                          <div className="flex items-center gap-2">
                            {isEditing ? (
                              <>
                                <button
                                  onClick={() => handleSaveEdit(row.employeeId)}
                                  className="p-1.5 text-green-600 hover:bg-green-50 rounded transition-colors"
                                  title="Save"
                                >
                                  <Save className="w-4 h-4" />
                                </button>
                                <button
                                  onClick={handleCancelEdit}
                                  className="px-3 py-1.5 text-sm text-gray-600 hover:bg-gray-50 rounded transition-colors"
                                  title="Cancel"
                                >
                                  Cancel
                                </button>
                              </>
                            ) : (
                              <button
                                onClick={() => handleEditEmployee(row.employeeId, row.tasks.map(t => t.taskId))}
                                className="p-1.5 text-blue-600 hover:bg-blue-50 rounded transition-colors"
                                title="Edit"
                              >
                                <Edit2 className="w-4 h-4" />
                              </button>
                            )}
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </CardContent>
      </Card>

      <Modal
        isOpen={isAssignModalOpen}
        onClose={() => setIsAssignModalOpen(false)}
        title="Assign Tasks"
      >
        <div className="space-y-4">
          <div>
            <label className="block text-sm text-gray-700 mb-1.5">Date</label>
            <input
              type="date"
              value={assignmentDate}
              onChange={(e) => setAssignmentDate(e.target.value)}
              className="w-full px-3 py-2 bg-gray-50 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-200 focus:border-blue-400"
            />
          </div>

          <div>
            <label className="block text-sm text-gray-700 mb-1.5">Assignment Type</label>
            <select
              value={assignmentType}
              onChange={(e) => setAssignmentType(e.target.value as 'Daily' | 'Weekly' | 'Monthly')}
              className="w-full px-3 py-2 bg-gray-50 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-200 focus:border-blue-400"
            >
              <option value="Daily">Daily</option>
              <option value="Weekly">Weekly</option>
              <option value="Monthly">Monthly</option>
            </select>
          </div>

          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label className="block text-sm text-gray-700">
                Employee ({selectedEmployees.length} selected)
              </label>
              <button
                type="button"
                onClick={toggleAllEmployees}
                className="text-sm text-blue-600 hover:text-blue-700"
              >
                {selectedEmployees.length === activeEmployees.length ? 'Deselect All' : 'Select All'}
              </button>
            </div>
            <div className="border border-gray-300 rounded-lg p-3 max-h-48 overflow-y-auto bg-gray-50 space-y-2">
              {activeEmployees.map(employee => (
                <label key={employee.id} className="flex items-center gap-3 py-1.5 px-2 rounded hover:bg-white cursor-pointer">
                  <input
                    type="checkbox"
                    checked={selectedEmployees.includes(employee.id)}
                    onChange={() => toggleSelectedEmployee(employee.id)}
                    className="w-4 h-4 text-blue-600 rounded"
                  />
                  <span className="text-sm text-gray-800">{employee.name} ({employee.employeeCode})</span>
                </label>
              ))}
            </div>
          </div>

          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label className="block text-sm text-gray-700">
                Task Assignment ({selectedTasks.length} selected)
              </label>
              <button
                type="button"
                onClick={toggleAllTasks}
                className="text-sm text-blue-600 hover:text-blue-700"
              >
                {selectedTasks.length === taskOptions.length ? 'Deselect All' : 'Select All'}
              </button>
            </div>
            <div className="border border-gray-300 rounded-lg p-3 max-h-64 overflow-y-auto bg-gray-50 space-y-2">
              {taskOptions.map(task => (
                <label key={task.id} className="flex items-center justify-between gap-3 py-1.5 px-2 rounded hover:bg-white cursor-pointer">
                  <span className="flex items-center gap-3 min-w-0">
                    <input
                      type="checkbox"
                      checked={selectedTasks.includes(task.id)}
                      onChange={() => toggleSelectedTask(task.id)}
                      className="w-4 h-4 text-blue-600 rounded"
                    />
                    <span className="text-sm text-gray-800 truncate">{task.label}</span>
                  </span>
                  <Badge variant={task.taskType === 'Measurable' ? 'info' : 'default'} className="text-xs flex-shrink-0">
                    {task.taskType}
                  </Badge>
                </label>
              ))}
            </div>
          </div>

          {selectedEmployees.length > 0 && selectedTasks.length > 0 && (
            <div className={selectedEmployeesOverLimit.length > 0 ? 'bg-red-50 border border-red-200 rounded-lg p-3' : 'bg-green-50 border border-green-200 rounded-lg p-3'}>
              <p className={selectedEmployeesOverLimit.length > 0 ? 'text-sm text-red-800' : 'text-sm text-green-800'}>
                <strong>Will create:</strong> {selectedEmployees.length} employee(s) x {selectedTasks.length} task(s) = <strong>{selectedAssignmentCount} assignments</strong>
              </p>
              <p className={selectedEmployeesOverLimit.length > 0 ? 'text-xs text-red-700 mt-1' : 'text-xs text-green-700 mt-1'}>
                Limit: maximum 3 tasks per employee per day. Existing tasks are counted and duplicates are ignored.
              </p>
            </div>
          )}

          <div className="flex gap-3 pt-4">
            <Button variant="secondary" onClick={() => setIsAssignModalOpen(false)} className="flex-1">
              Cancel
            </Button>
            <Button
              onClick={handleBulkAssign}
              className="flex-1"
              disabled={selectedEmployees.length === 0 || selectedTasks.length === 0 || selectedEmployeesOverLimit.length > 0}
            >
              Assign Tasks
            </Button>
          </div>
        </div>
      </Modal>
    </div>
  );
}
