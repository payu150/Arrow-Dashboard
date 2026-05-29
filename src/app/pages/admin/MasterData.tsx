import { useEffect, useState } from 'react';
import { Card, CardContent } from '../../components/ui/card';
import { Badge } from '../../components/ui/badge';
import { DataTable, Column } from '../../components/admin/DataTable';
import { Modal } from '../../components/ui/Modal';
import { Input } from '../../components/ui/input';
import { Select } from '../../components/ui/select';
import { Button } from '../../components/ui/button';
import { 
  Users, 
  FolderKanban, 
  ListChecks, 
  Plus,
  Edit2,
  Trash2,
  Eye,
  EyeOff,
} from 'lucide-react';
import { 
  Employee,
  Project,
  Task,
} from '../../data/mockData';
import { useEmsData } from '../../context/EmsDataContext';
import { toast } from 'sonner';

type TabType = 'employees' | 'projects' | 'tasks';
type TaskComplexity = 'Low' | 'Medium' | 'High';

const complexityWeightage: Record<TaskComplexity, string> = {
  High: '90',
  Medium: '85',
  Low: '80',
};

function inferComplexity(task: Pick<Task, 'type' | 'complexity' | 'weightage'>): TaskComplexity | null {
  if (task.type !== 'Non-Measurable') return null;
  if (task.complexity) return task.complexity;
  return null;
}

export default function MasterData() {
  const [activeTab, setActiveTab] = useState<TabType>('employees');
  const {
    employees,
    projects,
    tasks,
    isLoading,
    error,
    saveEmployee,
    deleteEmployee,
    saveProject,
    deleteProject,
    saveTask,
    deleteTask,
  } = useEmsData();
  
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [modalMode, setModalMode] = useState<'add' | 'edit'>('add');
  const [selectedItem, setSelectedItem] = useState<any>(null);
  const [isSaving, setIsSaving] = useState(false);
  const [localTaskComplexity, setLocalTaskComplexity] = useState<Record<string, TaskComplexity>>({});
  const [isBulkImportOpen, setIsBulkImportOpen] = useState(false);
  const [bulkImportText, setBulkImportText] = useState('');
  const [isBulkImporting, setIsBulkImporting] = useState(false);

  // Employee form state
  const [employeeForm, setEmployeeForm] = useState({
    name: '',
    employeeCode: '',
    email: '',
    jobRole: '',
    role: 'Employee' as 'Admin' | 'Employee',
    status: 'Active' as 'Active' | 'Inactive',
  });
  const [employeePassword, setEmployeePassword] = useState('');

  // Project form state
  const [projectForm, setProjectForm] = useState({
    name: '',
    link: '',
    status: 'Active' as 'Active' | 'Inactive',
  });

  // Task form state
  const [taskForm, setTaskForm] = useState({
    projectId: '',
    name: '',
    type: 'Non-Measurable' as 'Measurable' | 'Non-Measurable',
    complexity: 'Medium' as TaskComplexity,
    weightage: '',
    targetCount: '',
    targetTimeCount: '',
    status: 'Active' as 'Active' | 'Inactive',
  });
  const [applyToPreviousTargets, setApplyToPreviousTargets] = useState(false);
  const [previousTargetMode, setPreviousTargetMode] = useState<'all' | 'range'>('all');
  const [previousTargetStartDate, setPreviousTargetStartDate] = useState('');
  const [previousTargetEndDate, setPreviousTargetEndDate] = useState('');

  const activeProjects = projects.filter((project) => project.status === 'Active');
  const defaultProjectId = activeProjects[0]?.id || '';

  const tabs = [
    { id: 'employees', label: 'Employees', icon: Users, count: employees.length },
    { id: 'projects', label: 'Projects', icon: FolderKanban, count: projects.length },
    { id: 'tasks', label: 'Tasks', icon: ListChecks, count: tasks.length },
  ];

  useEffect(() => {
    if (activeTab !== 'tasks' || !isModalOpen || taskForm.projectId || !defaultProjectId) return;
    setTaskForm((current) => ({ ...current, projectId: defaultProjectId }));
  }, [activeTab, defaultProjectId, isModalOpen, taskForm.projectId]);

  // Employee Columns
  const employeeColumns: Column<Employee>[] = [
    { key: 'employeeCode', label: 'Employee Code', sortable: true },
    { key: 'name', label: 'Name', sortable: true },
    { key: 'email', label: 'Email', sortable: true },
    { 
      key: 'role', 
      label: 'Role', 
      sortable: true,
      render: (employee) => (
        <Badge variant={employee.role === 'Admin' ? 'info' : 'default'}>
          {employee.role}
        </Badge>
      ),
    },
    { 
      key: 'status', 
      label: 'Status', 
      sortable: true,
      render: (employee) => (
        <Badge variant={employee.status === 'Active' ? 'success' : 'error'}>
          {employee.status}
        </Badge>
      ),
    },
    {
      key: 'actions',
      label: 'Actions',
      render: (employee) => (
        <div className="flex items-center gap-2">
          <button
            onClick={(e) => {
              e.stopPropagation();
              handleEdit('employee', employee);
            }}
            className="p-1.5 text-blue-600 hover:bg-blue-50 rounded transition-colors"
            title="Edit"
          >
            <Edit2 className="w-4 h-4" />
          </button>
          <button
            onClick={(e) => {
              e.stopPropagation();
              handleToggleStatus('employee', employee);
            }}
            className="p-1.5 text-gray-600 hover:bg-gray-50 rounded transition-colors"
            title={employee.status === 'Active' ? 'Deactivate' : 'Activate'}
          >
            {employee.status === 'Active' ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
          </button>
          <button
            onClick={(e) => {
              e.stopPropagation();
              handleDelete('employee', employee);
            }}
            className="p-1.5 text-red-600 hover:bg-red-50 rounded transition-colors"
            title="Delete"
          >
            <Trash2 className="w-4 h-4" />
          </button>
        </div>
      ),
    },
  ];

  // Project Columns
  const projectColumns: Column<Project>[] = [
    { key: 'name', label: 'Project Name', sortable: true },
    {
      key: 'link',
      label: 'Project Link',
      render: (project) => project.link ? (
        <a href={project.link} target="_blank" rel="noreferrer" className="text-blue-600 hover:text-blue-700 underline">Open Link</a>
      ) : (
        <span className="text-gray-500">-</span>
      ),
    },
    { 
      key: 'status', 
      label: 'Status', 
      sortable: true,
      render: (project) => (
        <Badge variant={project.status === 'Active' ? 'success' : 'error'}>
          {project.status}
        </Badge>
      ),
    },
    {
      key: 'taskCount',
      label: 'Tasks',
      render: (project) => {
        const taskCount = tasks.filter(t => t.projectId === project.id).length;
        return <span className="text-gray-600">{taskCount} tasks</span>;
      },
    },
    {
      key: 'actions',
      label: 'Actions',
      render: (project) => (
        <div className="flex items-center gap-2">
          <button
            onClick={(e) => {
              e.stopPropagation();
              handleEdit('project', project);
            }}
            className="p-1.5 text-blue-600 hover:bg-blue-50 rounded transition-colors"
            title="Edit"
          >
            <Edit2 className="w-4 h-4" />
          </button>
          <button
            onClick={(e) => {
              e.stopPropagation();
              handleToggleStatus('project', project);
            }}
            className="p-1.5 text-gray-600 hover:bg-gray-50 rounded transition-colors"
            title={project.status === 'Active' ? 'Deactivate' : 'Activate'}
          >
            {project.status === 'Active' ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
          </button>
          <button
            onClick={(e) => {
              e.stopPropagation();
              handleDelete('project', project);
            }}
            className="p-1.5 text-red-600 hover:bg-red-50 rounded transition-colors"
            title="Delete"
          >
            <Trash2 className="w-4 h-4" />
          </button>
        </div>
      ),
    },
  ];

  // Task Columns
  const taskColumns: Column<Task>[] = [
    {
      key: 'name',
      label: 'Task Name',
      sortable: true,
    },
    {
      key: 'projectId',
      label: 'Project',
      sortable: true,
      render: (task) => {
        const project = projects.find(p => p.id === task.projectId);
        return <span className="text-gray-700">{project?.name || 'Unknown'}</span>;
      },
    },
    {
      key: 'type',
      label: 'Type',
      sortable: true,
      render: (task) => (
        <Badge variant={task.type === 'Measurable' ? 'info' : 'default'}>
          {task.type}
        </Badge>
      ),
    },
    {
      key: 'complexity',
      label: 'Complexity',
      render: (task) => (
        <span className="text-gray-600">
          {task.type === 'Non-Measurable' ? localTaskComplexity[task.id] || inferComplexity(task) || '-' : 'N/A'}
        </span>
      ),
    },
    {
      key: 'weightage',
      label: 'Weightage (%)',
      sortable: true,
      render: (task) => (
        <span className="text-gray-700">{task.weightage}%</span>
      ),
    },
    {
      key: 'targetCount',
      label: 'Target Count',
      render: (task) => (
        <span className="text-gray-600">
          {task.targetCount === 'N/A' || task.targetCount === undefined ? 'N/A' : task.targetCount}
        </span>
      ),
    },
    {
      key: 'targetTimeCount',
      label: 'Target Time (mins)',
      render: (task) => (
        <span className="text-gray-600">
          {task.targetTimeCount === 'N/A' || task.targetTimeCount === undefined ? 'N/A' : task.targetTimeCount}
        </span>
      ),
    },
    {
      key: 'status',
      label: 'Status',
      sortable: true,
      render: (task) => (
        <Badge variant={task.status === 'Active' ? 'success' : 'error'}>
          {task.status}
        </Badge>
      ),
    },
    {
      key: 'actions',
      label: 'Actions',
      render: (task) => (
        <div className="flex items-center gap-2">
          <button
            onClick={(e) => {
              e.stopPropagation();
              handleEdit('task', task);
            }}
            className="p-1.5 text-blue-600 hover:bg-blue-50 rounded transition-colors"
            title="Edit"
          >
            <Edit2 className="w-4 h-4" />
          </button>
          <button
            onClick={(e) => {
              e.stopPropagation();
              handleToggleStatus('task', task);
            }}
            className="p-1.5 text-gray-600 hover:bg-gray-50 rounded transition-colors"
            title={task.status === 'Active' ? 'Deactivate' : 'Activate'}
          >
            {task.status === 'Active' ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
          </button>
          <button
            onClick={(e) => {
              e.stopPropagation();
              handleDelete('task', task);
            }}
            className="p-1.5 text-red-600 hover:bg-red-50 rounded transition-colors"
            title="Delete"
          >
            <Trash2 className="w-4 h-4" />
          </button>
        </div>
      ),
    },
  ];

  const handleAdd = () => {
    setModalMode('add');
    setSelectedItem(null);
    setEmployeeForm({ name: '', employeeCode: '', email: '', role: 'Employee', status: 'Active' });
    setEmployeePassword('');
    setProjectForm({ name: '', link: '', status: 'Active' });
    setTaskForm({
      projectId: defaultProjectId,
      name: '',
      type: 'Non-Measurable',
      complexity: 'Medium',
      weightage: complexityWeightage.Medium,
      targetCount: '',
      targetTimeCount: '',
      status: 'Active',
    });
    setApplyToPreviousTargets(false);
    setPreviousTargetMode('all');
    setPreviousTargetStartDate('');
    setPreviousTargetEndDate('');
    setIsModalOpen(true);
  };

  const handleEdit = (type: string, item: any) => {
    setModalMode('edit');
    setSelectedItem(item);

    if (type === 'employee') {
      setEmployeeForm(item);
      setEmployeePassword('');
    } else if (type === 'project') {
      setProjectForm({ name: item.name || '', link: item.link || '', status: item.status });
    } else if (type === 'task') {
      const inferredComplexity = localTaskComplexity[item.id] || inferComplexity(item) || 'Medium';
      setTaskForm({
        ...item,
        complexity: inferredComplexity,
        weightage: item.weightage?.toString() || '',
        targetCount: item.targetCount === 'N/A' ? '' : item.targetCount?.toString() || '',
        targetTimeCount: item.targetTimeCount === 'N/A' ? '' : item.targetTimeCount?.toString() || '',
      });
      setApplyToPreviousTargets(false);
      setPreviousTargetMode('all');
      setPreviousTargetStartDate('');
      setPreviousTargetEndDate('');
    }

    setIsModalOpen(true);
  };

  const handleSave = async () => {
    setIsSaving(true);

    try {
      if (activeTab === 'employees') {
        await saveEmployee(
          employeeForm,
          modalMode === 'edit' ? selectedItem.id : undefined,
          employeePassword.trim() || undefined,
        );
      } else if (activeTab === 'projects') {
        await saveProject({ ...projectForm, link: projectForm.link.trim() || null }, modalMode === 'edit' ? selectedItem.id : undefined);
      } else if (activeTab === 'tasks') {
        const selectedProjectId = taskForm.projectId || defaultProjectId;

        if (!selectedProjectId) {
          throw new Error('Create an active project before adding a task.');
        }

        if (
          modalMode === 'edit' &&
          applyToPreviousTargets &&
          previousTargetMode === 'range' &&
          !previousTargetStartDate
        ) {
          throw new Error('Select a start date for the previous target update range.');
        }
        if (
          modalMode === 'edit' &&
          applyToPreviousTargets &&
          previousTargetMode === 'range' &&
          previousTargetEndDate &&
          previousTargetEndDate < previousTargetStartDate
        ) {
          throw new Error('Previous target end date cannot be before the start date.');
        }

        await saveTask(
          {
            ...taskForm,
            projectId: selectedProjectId,
            complexity: taskForm.type === 'Non-Measurable' ? taskForm.complexity : null,
            weightage: parseInt(taskForm.weightage) || 0,
            targetCount:
              taskForm.type === 'Measurable' && taskForm.targetCount
                ? parseInt(taskForm.targetCount)
                : 'N/A',
            targetTimeCount:
              taskForm.type === 'Measurable' && taskForm.targetTimeCount
                ? parseInt(taskForm.targetTimeCount)
                : 'N/A',
          },
          modalMode === 'edit' ? selectedItem.id : undefined,
          {
            applyToPreviousTargets,
            previousTargetMode,
            previousTargetStartDate,
            previousTargetEndDate,
          },
        );

        if (taskForm.type === 'Non-Measurable') {
          const taskId = modalMode === 'edit' ? selectedItem.id : '';
          if (taskId) {
            setLocalTaskComplexity((current) => ({
              ...current,
              [taskId]: taskForm.complexity,
            }));
          }
        }
      }

      toast.success(`${modalMode === 'add' ? 'Created' : 'Updated'} successfully.`);
      setIsModalOpen(false);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Unable to save this record.');
    } finally {
      setIsSaving(false);
    }
  };

  const handleTaskTypeChange = (type: 'Measurable' | 'Non-Measurable') => {
    setTaskForm((current) => ({
      ...current,
      type,
      complexity: type === 'Non-Measurable' ? (current.complexity || 'Medium') : 'Medium',
      weightage: type === 'Non-Measurable' ? complexityWeightage[current.complexity || 'Medium'] : current.weightage,
      targetCount: type === 'Measurable' ? current.targetCount : '',
      targetTimeCount: type === 'Measurable' ? current.targetTimeCount : '',
    }));
  };

  const handleComplexityChange = (complexity: TaskComplexity) => {
    setTaskForm((current) => ({
      ...current,
      complexity,
      weightage: complexityWeightage[complexity],
    }));
  };

  const handleDelete = async (type: string, item: any) => {
    if (!confirm('Are you sure you want to delete this item?')) return;

    try {
      if (type === 'employee') {
        await deleteEmployee(item);
      } else if (type === 'project') {
        await deleteProject(item.id);
      } else if (type === 'task') {
        await deleteTask(item.id);
      }

      toast.success('Deleted successfully.');
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Unable to delete this record.');
    }
  };

  const handleToggleStatus = async (type: string, item: any) => {
    const nextStatus = item.status === 'Active' ? 'Inactive' : 'Active';

    try {
      if (type === 'employee') {
        await saveEmployee({ ...item, status: nextStatus }, item.id);
      } else if (type === 'project') {
        await saveProject({ ...item, link: item.link || null, status: nextStatus }, item.id);
      } else if (type === 'task') {
        await saveTask({ ...item, status: nextStatus }, item.id);
      }
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Unable to update status.');
    }
  };

  const parseBulkEmployees = (text: string) => {
    const lines = text
      .split(/\r?\n/)
      .map((line) => line.trim())
      .filter(Boolean);

    if (lines.length < 2) {
      throw new Error('Paste the full table including the header row.');
    }

    const sep = lines[0].includes('\t') ? '\t' : ',';
    const headers = lines[0].split(sep).map((h) => h.trim().toLowerCase());

    const idxName = headers.findIndex((h) => h === 'employee name' || h === 'name');
    const idxCode = headers.findIndex((h) => h === 'employee code' || h === 'employee code ' || h === 'employee no.' || h === 'employee no' || h === 'emp code');
    const idxJobRole = headers.findIndex((h) => h === 'job role');
    const idxAccessRole = headers.findIndex((h) => h === 'access role');
    const idxEmail = headers.findIndex((h) => h === 'email');
    const idxPassword = headers.findIndex((h) => h === 'password');

    if (idxName === -1 || idxEmail === -1 || idxPassword === -1) {
      throw new Error('Header must include: Employee Name, Email, Password. Employee code is required too.');
    }

    return lines.slice(1).map((line) => {
      const cols = line.split(sep).map((c) => c.trim());
      const name = cols[idxName] || '';
      const employeeCode = idxCode >= 0 ? (cols[idxCode] || '') : '';
      const jobRole = idxJobRole >= 0 ? (cols[idxJobRole] || '') : '';
      const accessRole = idxAccessRole >= 0 ? (cols[idxAccessRole] || 'Employee') : 'Employee';
      const email = cols[idxEmail] || '';
      const password = cols[idxPassword] || '';

      const normalizedAccessRole = accessRole.toLowerCase().includes('admin') ? 'Admin' : 'Employee';
      return { name, employeeCode, jobRole, role: normalizedAccessRole as 'Admin' | 'Employee', email, password };
    });
  };

  const handleBulkImportEmployees = async () => {
    setIsBulkImporting(true);
    try {
      const rows = parseBulkEmployees(bulkImportText);
      const skipped: string[] = [];
      const employeesByCode = new Map(
        employees.map((e) => [String(e.employeeCode || '').trim().toLowerCase(), e]),
      );
      const employeesByEmail = new Map(
        employees.map((e) => [String(e.email || '').trim().toLowerCase(), e]),
      );

      for (const row of rows) {
        if (!row.name || !row.employeeCode || !row.email || !row.password) {
          skipped.push(row.name || row.email || '(missing)');
          continue;
        }

        const keyCode = row.employeeCode.trim().toLowerCase();
        const keyEmail = row.email.trim().toLowerCase();
        const existing = employeesByCode.get(keyCode) || employeesByEmail.get(keyEmail);

        const payload = {
          name: row.name,
          employeeCode: row.employeeCode,
          email: row.email,
          jobRole: row.jobRole,
          role: row.role,
          status: 'Active' as const,
        };

        if (existing?.id) {
          // Update profile + reset password (via employee-admin update action).
          await saveEmployee(payload, existing.id, row.password);
        } else {
          // Create new auth user + profile.
          await saveEmployee(payload, undefined, row.password);
        }
      }

      if (skipped.length > 0) {
        toast.error(`Imported with ${skipped.length} skipped row(s) missing required fields (name/code/email/password).`);
      } else {
        toast.success('Employees imported successfully.');
      }

      setIsBulkImportOpen(false);
      setBulkImportText('');
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Unable to import employees.');
    } finally {
      setIsBulkImporting(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-gray-900 mb-1">Team & Tasks</h1>
          <p className="text-sm text-gray-600">Manage employees, projects, and tasks</p>
        </div>
        <div className="flex items-center gap-2">
          {activeTab === 'employees' && (
            <Button variant="secondary" onClick={() => setIsBulkImportOpen(true)}>
              Bulk Import
            </Button>
          )}
          <Button onClick={handleAdd} className="flex items-center gap-2">
            <Plus className="w-4 h-4" />
            Add {activeTab === 'employees' ? 'Employee' : activeTab === 'projects' ? 'Project' : 'Task'}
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
            <p className="text-sm text-gray-600">Loading EMS data...</p>
          </CardContent>
        </Card>
      )}

      {/* Tabs */}
      <div className="border-b border-gray-200">
        <nav className="flex space-x-8">
          {tabs.map((tab) => {
            const Icon = tab.icon;
            const isActive = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id as TabType)}
                className={`flex items-center gap-2 pb-4 px-1 border-b-2 transition-colors ${
                  isActive
                    ? 'border-blue-600 text-blue-600'
                    : 'border-transparent text-gray-600 hover:text-gray-900 hover:border-gray-300'
                }`}
              >
                <Icon className="w-5 h-5" />
                <span>{tab.label}</span>
                <Badge variant={isActive ? 'info' : 'default'}>{tab.count}</Badge>
              </button>
            );
          })}
        </nav>
      </div>

      {/* Content */}
      <Card>
        <CardContent className="pt-6">
          {activeTab === 'employees' && (
            <DataTable
              data={employees}
              columns={employeeColumns}
              searchKeys={['name', 'email', 'employeeCode']}
              searchPlaceholder="Search employees by name, email, or code..."
              emptyMessage="No employees found"
            />
          )}

          {activeTab === 'projects' && (
            <DataTable
              data={projects}
              columns={projectColumns}
              searchKeys={['name']}
              searchPlaceholder="Search projects by name..."
              emptyMessage="No projects found"
            />
          )}

          {activeTab === 'tasks' && (
            <DataTable
              data={tasks}
              columns={taskColumns}
              searchKeys={['name']}
              searchPlaceholder="Search tasks by name..."
              emptyMessage="No tasks found"
            />
          )}
        </CardContent>
      </Card>

      {/* Modal */}
      <Modal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        title={`${modalMode === 'add' ? 'Add' : 'Edit'} ${
          activeTab === 'employees' ? 'Employee' : activeTab === 'projects' ? 'Project' : 'Task'
        }`}
      >
        <div className="space-y-4">
          {activeTab === 'employees' && (
            <>
              <Input
                label="Name"
                value={employeeForm.name}
                onChange={(e) => setEmployeeForm({ ...employeeForm, name: e.target.value })}
                placeholder="Enter employee name"
              />
              <Input
                label="Employee Code"
                value={employeeForm.employeeCode}
                onChange={(e) => setEmployeeForm({ ...employeeForm, employeeCode: e.target.value })}
                placeholder="e.g., EMP001"
              />
              <Input
                label="Email"
                type="email"
                value={employeeForm.email}
                onChange={(e) => setEmployeeForm({ ...employeeForm, email: e.target.value })}
                placeholder="employee@company.com"
              />
              <Input
                label="Job Role"
                value={employeeForm.jobRole}
                onChange={(e) => setEmployeeForm({ ...employeeForm, jobRole: e.target.value })}
                placeholder="e.g., AI Tutor"
              />
              <Input
                label={modalMode === 'add' ? 'Initial Password' : 'New Password'}
                type="password"
                value={employeePassword}
                onChange={(e) => setEmployeePassword(e.target.value)}
                placeholder={modalMode === 'add' ? 'Set login password' : 'Leave blank to keep current password'}
              />
              <Select
                label="Role"
                value={employeeForm.role}
                onChange={(e) => setEmployeeForm({ ...employeeForm, role: e.target.value as 'Admin' | 'Employee' })}
                options={[
                  { value: 'Employee', label: 'Employee' },
                  { value: 'Admin', label: 'Admin' },
                ]}
              />
              <Select
                label="Status"
                value={employeeForm.status}
                onChange={(e) => setEmployeeForm({ ...employeeForm, status: e.target.value as 'Active' | 'Inactive' })}
                options={[
                  { value: 'Active', label: 'Active' },
                  { value: 'Inactive', label: 'Inactive' },
                ]}
              />
            </>
          )}

          {activeTab === 'projects' && (
            <>
              <Input
                label="Project Name"
                value={projectForm.name}
                onChange={(e) => setProjectForm({ ...projectForm, name: e.target.value })}
                placeholder="Enter project name"
              />
              <Input
                label="Project Link"
                type="url"
                value={projectForm.link}
                onChange={(e) => setProjectForm({ ...projectForm, link: e.target.value })}
                placeholder="PDF, document, or Notion link"
              />
              <Select
                label="Status"
                value={projectForm.status}
                onChange={(e) => setProjectForm({ ...projectForm, status: e.target.value as 'Active' | 'Inactive' })}
                options={[
                  { value: 'Active', label: 'Active' },
                  { value: 'Inactive', label: 'Inactive' },
                ]}
              />
            </>
          )}

          {activeTab === 'tasks' && (
            <>
              <Select
                label="Project"
                value={taskForm.projectId}
                onChange={(e) => setTaskForm({ ...taskForm, projectId: e.target.value })}
                options={activeProjects.map(p => ({ value: p.id, label: p.name }))}
              />
              <Input
                label="Task Name"
                value={taskForm.name}
                onChange={(e) => setTaskForm({ ...taskForm, name: e.target.value })}
                placeholder="Enter task name"
              />
              <Select
                label="Type"
                value={taskForm.type}
                onChange={(e) => handleTaskTypeChange(e.target.value as 'Measurable' | 'Non-Measurable')}
                options={[
                  { value: 'Non-Measurable', label: 'Non-Measurable' },
                  { value: 'Measurable', label: 'Measurable' },
                ]}
              />
              {taskForm.type === 'Non-Measurable' && (
                <Select
                  label="Complexity"
                  value={taskForm.complexity}
                  onChange={(e) => handleComplexityChange(e.target.value as TaskComplexity)}
                  options={[
                    { value: 'Low', label: 'Low' },
                    { value: 'Medium', label: 'Medium' },
                    { value: 'High', label: 'High' },
                  ]}
                />
              )}
              {taskForm.type === 'Non-Measurable' && (
                <p className="text-xs text-gray-500 -mt-2">
                  Note: The weightage for complexity levels is predefined by default - High (90%), Medium (85%), Low (80%).
                </p>
              )}
              <Input
                label="Task Weightage (%)"
                type="number"
                value={taskForm.weightage}
                onChange={(e) => setTaskForm({ ...taskForm, weightage: e.target.value })}
                placeholder="Auto-filled from complexity, editable if needed"
              />
              {taskForm.type === 'Non-Measurable' && (
                <p className="text-xs text-gray-500 -mt-2">
                  Note: Enter a value only if you want to override the default weightage.
                </p>
              )}
              {taskForm.type === 'Measurable' && (
                <>
                  <Input
                    label="Target Count"
                    type="number"
                    value={taskForm.targetCount}
                    onChange={(e) => setTaskForm({ ...taskForm, targetCount: e.target.value })}
                    placeholder="Enter target count (or leave empty for N/A)"
                  />
                  <Input
                    label="Target Time Count (minutes)"
                    type="number"
                    value={taskForm.targetTimeCount}
                    onChange={(e) => setTaskForm({ ...taskForm, targetTimeCount: e.target.value })}
                    placeholder="Enter target time in minutes (or leave empty for N/A)"
                  />
                  <p className="text-xs text-gray-500 -mt-2">
                    Note: Targets represent full-day (8 hours) and will be pro-rated during EOD calculation
                  </p>
                </>
              )}
              {modalMode === 'edit' && (
                <div className="rounded-lg border border-gray-200 bg-gray-50 p-4 space-y-3">
                  <div>
                    <p className="text-sm font-medium text-gray-900">Target change behavior</p>
                    <p className="text-xs text-gray-500">
                      By default, target, complexity, and weightage edits apply from today onwards. Past assignment targets stay locked.
                    </p>
                  </div>
                  <label className="flex items-start gap-3 text-sm text-gray-700">
                    <input
                      type="checkbox"
                      checked={applyToPreviousTargets}
                      onChange={(e) => {
                        setApplyToPreviousTargets(e.target.checked);
                        if (!e.target.checked) {
                          setPreviousTargetMode('all');
                          setPreviousTargetStartDate('');
                          setPreviousTargetEndDate('');
                        }
                      }}
                      className="mt-1 h-4 w-4 rounded border-gray-300 text-blue-600 focus:ring-blue-500"
                    />
                    <span>
                      <span className="block font-medium text-gray-900">Apply changes to previous targets?</span>
                      <span className="text-xs text-gray-500">Turn this on only when historical performance should be recalculated with the new target settings.</span>
                    </span>
                  </label>
                  {applyToPreviousTargets && (
                    <div className="ml-7 space-y-3 rounded-md border border-gray-200 bg-white p-3">
                      <label className="flex items-center gap-2 text-sm text-gray-700">
                        <input
                          type="radio"
                          name="previousTargetMode"
                          checked={previousTargetMode === 'all'}
                          onChange={() => setPreviousTargetMode('all')}
                          className="h-4 w-4 border-gray-300 text-blue-600 focus:ring-blue-500"
                        />
                        Update all previous targets
                      </label>
                      <label className="flex items-center gap-2 text-sm text-gray-700">
                        <input
                          type="radio"
                          name="previousTargetMode"
                          checked={previousTargetMode === 'range'}
                          onChange={() => setPreviousTargetMode('range')}
                          className="h-4 w-4 border-gray-300 text-blue-600 focus:ring-blue-500"
                        />
                        Update for a specific date range
                      </label>
                      {previousTargetMode === 'range' && (
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
                          <div>
                            <label className="block text-xs font-medium text-gray-700 mb-1">Start Date</label>
                            <input
                              type="date"
                              value={previousTargetStartDate}
                              onChange={(e) => setPreviousTargetStartDate(e.target.value)}
                              className="w-full px-3 py-2 bg-gray-50 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-200 focus:border-blue-400"
                            />
                          </div>
                          <div>
                            <label className="block text-xs font-medium text-gray-700 mb-1">End Date Optional</label>
                            <input
                              type="date"
                              value={previousTargetEndDate}
                              onChange={(e) => setPreviousTargetEndDate(e.target.value)}
                              className="w-full px-3 py-2 bg-gray-50 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-200 focus:border-blue-400"
                            />
                          </div>
                        </div>
                      )}
                    </div>
                  )}
                  <label className="flex items-center gap-3 text-sm text-gray-700">
                    <input
                      type="checkbox"
                      checked={!applyToPreviousTargets}
                      readOnly
                      className="h-4 w-4 rounded border-gray-300 text-blue-600"
                    />
                    Apply changes from today onwards
                  </label>
                </div>
              )}
              <Select
                label="Status"
                value={taskForm.status}
                onChange={(e) => setTaskForm({ ...taskForm, status: e.target.value as 'Active' | 'Inactive' })}
                options={[
                  { value: 'Active', label: 'Active' },
                  { value: 'Inactive', label: 'Inactive' },
                ]}
              />
            </>
          )}

          <div className="flex gap-3 pt-4">
            <Button variant="secondary" onClick={() => setIsModalOpen(false)} className="flex-1">
              Cancel
            </Button>
            <Button onClick={handleSave} className="flex-1" disabled={isSaving}>
              {isSaving ? 'Saving...' : modalMode === 'add' ? 'Add' : 'Save Changes'}
            </Button>
          </div>
        </div>
      </Modal>

      <Modal
        isOpen={isBulkImportOpen}
        onClose={() => setIsBulkImportOpen(false)}
        title="Bulk Import Employees"
      >
        <div className="space-y-4">
          <p className="text-sm text-gray-600">
            Paste the table from Excel/Sheets (tab-separated works best). Required columns: Employee Name, Employee code, Job Role, Access role, Email, Password.
          </p>
          <textarea
            value={bulkImportText}
            onChange={(e) => setBulkImportText(e.target.value)}
            rows={10}
            className="w-full rounded-lg border border-gray-300 bg-gray-50 p-3 text-sm font-mono focus:outline-none focus:ring-2 focus:ring-blue-200 focus:border-blue-400"
            placeholder="Team\tEmployee code\tJob Role\tAccess role\tEmail\tPassword\n..."
          />
          <div className="flex gap-3 pt-2">
            <Button variant="secondary" onClick={() => setIsBulkImportOpen(false)} className="flex-1">
              Cancel
            </Button>
            <Button onClick={handleBulkImportEmployees} className="flex-1" disabled={isBulkImporting}>
              {isBulkImporting ? 'Importing...' : 'Import'}
            </Button>
          </div>
        </div>
      </Modal>
    </div>
  );
}
