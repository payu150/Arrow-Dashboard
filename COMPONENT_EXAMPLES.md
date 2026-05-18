# Component Examples & Usage Guide

This document provides copy-paste ready examples for all components in the design system.

---

## Buttons

### Primary Button
```tsx
import { Button } from './components/ui/Button';
import { Plus } from 'lucide-react';

<Button>Save Changes</Button>

// With Icon
<Button>
  <Plus className="w-4 h-4" />
  Add Employee
</Button>
```

### Button Variants
```tsx
// Secondary (outline)
<Button variant="secondary">Cancel</Button>

// Destructive (danger)
<Button variant="destructive">Delete</Button>

// Ghost (transparent)
<Button variant="ghost">View Details</Button>
```

### Button Sizes
```tsx
<Button size="sm">Small</Button>
<Button size="default">Default</Button>
<Button size="lg">Large</Button>
```

### Button States
```tsx
<Button disabled>Disabled</Button>
<Button loading>Loading...</Button>
```

---

## Inputs

### Basic Input
```tsx
import { Input } from './components/ui/Input';

<Input
  label="Employee Name"
  placeholder="Enter name"
  value={name}
  onChange={(e) => setName(e.target.value)}
/>
```

### Input with Error
```tsx
<Input
  label="Email"
  type="email"
  value={email}
  onChange={(e) => setEmail(e.target.value)}
  error="Please enter a valid email"
/>
```

### Input Types
```tsx
<Input type="text" label="Name" />
<Input type="email" label="Email" />
<Input type="password" label="Password" />
<Input type="number" label="Target" />
<Input type="date" label="Start Date" />
```

---

## Select Dropdowns

### Basic Select
```tsx
import { Select } from './components/ui/Select';

<Select
  label="Status"
  value={status}
  onChange={(e) => setStatus(e.target.value)}
  options={[
    { value: 'active', label: 'Active' },
    { value: 'inactive', label: 'Inactive' }
  ]}
/>
```

### Select with Multiple Options
```tsx
<Select
  label="Employee"
  value={employeeId}
  onChange={(e) => setEmployeeId(e.target.value)}
  options={employees.map(emp => ({
    value: emp.id,
    label: `${emp.name} (${emp.employeeCode})`
  }))}
/>
```

---

## Search Bars

### Search with Icon
```tsx
import { Search } from 'lucide-react';

<div className="relative">
  <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400" />
  <input
    type="text"
    placeholder="Search employees..."
    value={searchQuery}
    onChange={(e) => setSearchQuery(e.target.value)}
    className="w-full pl-10 pr-4 py-2.5 bg-white border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-200 focus:border-blue-400"
  />
</div>
```

### Search with Clear Button
```tsx
import { Search, X } from 'lucide-react';

<div className="relative">
  <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400" />
  <input
    type="text"
    placeholder="Search..."
    value={searchQuery}
    onChange={(e) => setSearchQuery(e.target.value)}
    className="w-full pl-10 pr-10 py-2.5 bg-white border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-200 focus:border-blue-400"
  />
  {searchQuery && (
    <button
      onClick={() => setSearchQuery('')}
      className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600"
    >
      <X className="w-5 h-5" />
    </button>
  )}
</div>
```

---

## Tables

### Basic DataTable
```tsx
import { DataTable, Column } from './components/admin/DataTable';
import { Badge } from './components/ui/Badge';

const columns: Column<Employee>[] = [
  { 
    key: 'employeeCode', 
    label: 'Employee Code', 
    sortable: true 
  },
  { 
    key: 'name', 
    label: 'Name', 
    sortable: true 
  },
  { 
    key: 'email', 
    label: 'Email', 
    sortable: true 
  },
  { 
    key: 'status', 
    label: 'Status', 
    sortable: true,
    render: (employee) => (
      <Badge variant={employee.status === 'Active' ? 'success' : 'error'}>
        {employee.status}
      </Badge>
    )
  }
];

<DataTable
  data={employees}
  columns={columns}
  searchKeys={['name', 'email', 'employeeCode']}
  searchPlaceholder="Search employees..."
  emptyMessage="No employees found"
/>
```

### Table with Actions
```tsx
import { Edit2, Trash2 } from 'lucide-react';

const columnsWithActions: Column<Employee>[] = [
  ...columns,
  {
    key: 'actions',
    label: 'Actions',
    render: (employee) => (
      <div className="flex items-center gap-2">
        <button
          onClick={() => handleEdit(employee)}
          className="p-1.5 text-blue-600 hover:bg-blue-50 rounded transition-colors"
        >
          <Edit2 className="w-4 h-4" />
        </button>
        <button
          onClick={() => handleDelete(employee.id)}
          className="p-1.5 text-red-600 hover:bg-red-50 rounded transition-colors"
        >
          <Trash2 className="w-4 h-4" />
        </button>
      </div>
    )
  }
];
```

---

## Cards

### Basic Card
```tsx
import { Card, CardContent, CardHeader, CardTitle } from './components/ui/Card';

<Card>
  <CardHeader>
    <CardTitle>Card Title</CardTitle>
  </CardHeader>
  <CardContent>
    <p>Card content goes here</p>
  </CardContent>
</Card>
```

### Card with Icon Header
```tsx
import { Users } from 'lucide-react';

<Card>
  <CardHeader>
    <CardTitle className="flex items-center gap-2">
      <Users className="w-5 h-5 text-blue-600" />
      Employee List
    </CardTitle>
  </CardHeader>
  <CardContent>
    Content here
  </CardContent>
</Card>
```

---

## KPI Widgets / Stats Cards

### Basic Stats Card
```tsx
import { StatsCard } from './components/admin/StatsCard';
import { Users } from 'lucide-react';

<StatsCard
  label="Total Employees"
  value={42}
  icon={Users}
  color="blue"
/>
```

### Stats Card with Subtitle
```tsx
<StatsCard
  label="Present Today"
  value={38}
  icon={UserCheck}
  color="green"
  subtitle="90% attendance rate"
/>
```

### Stats Card with Trend
```tsx
<StatsCard
  label="Task Completion"
  value="87%"
  icon={TrendingUp}
  color="purple"
  trend={{ value: '5.2%', direction: 'up' }}
/>
```

### Grid of Stats Cards
```tsx
<div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
  <StatsCard label="Total Employees" value={42} icon={Users} color="blue" />
  <StatsCard label="Present Today" value={38} icon={UserCheck} color="green" />
  <StatsCard label="Absent Today" value={4} icon={UserX} color="red" />
  <StatsCard label="Missing EOD" value={2} icon={AlertCircle} color="yellow" />
</div>
```

---

## Badges / Status Pills

### Badge Variants
```tsx
import { Badge } from './components/ui/Badge';

<Badge variant="success">Active</Badge>
<Badge variant="error">Absent</Badge>
<Badge variant="warning">Pending</Badge>
<Badge variant="info">Leave</Badge>
<Badge variant="default">Inactive</Badge>
```

### Status-based Badges
```tsx
// Attendance Status
<Badge variant={status === 'Present' ? 'success' : 'error'}>
  {status}
</Badge>

// Task Status
<Badge variant={task.status === 'Completed' ? 'success' : 'info'}>
  {task.status}
</Badge>
```

---

## Alerts

### Success Alert
```tsx
import { CheckCircle2 } from 'lucide-react';

<div className="bg-green-50 border border-green-200 rounded-lg p-4">
  <div className="flex items-start gap-3">
    <CheckCircle2 className="w-5 h-5 text-green-600 flex-shrink-0" />
    <div>
      <h3 className="text-gray-900 mb-1">Success</h3>
      <p className="text-sm text-gray-700">Employee added successfully!</p>
    </div>
  </div>
</div>
```

### Error Alert
```tsx
import { XCircle } from 'lucide-react';

<div className="bg-red-50 border border-red-200 rounded-lg p-4">
  <div className="flex items-start gap-3">
    <XCircle className="w-5 h-5 text-red-600 flex-shrink-0" />
    <div>
      <h3 className="text-gray-900 mb-1">Error</h3>
      <p className="text-sm text-gray-700">Failed to save changes</p>
    </div>
  </div>
</div>
```

### Warning Alert
```tsx
import { AlertTriangle } from 'lucide-react';

<div className="bg-yellow-50 border border-yellow-200 rounded-lg p-4">
  <div className="flex items-start gap-3">
    <AlertTriangle className="w-5 h-5 text-yellow-600 flex-shrink-0" />
    <div>
      <h3 className="text-gray-900 mb-1">Warning</h3>
      <p className="text-sm text-gray-700">3 employees have missing EOD reports</p>
    </div>
  </div>
</div>
```

### Info Alert
```tsx
import { Info } from 'lucide-react';

<div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
  <div className="flex items-start gap-3">
    <Info className="w-5 h-5 text-blue-600 flex-shrink-0" />
    <div>
      <h3 className="text-gray-900 mb-1">Information</h3>
      <p className="text-sm text-gray-700">You can only assign tasks to active employees</p>
    </div>
  </div>
</div>
```

---

## Modals

### Basic Modal
```tsx
import { Modal } from './components/ui/Modal';
import { Button } from './components/ui/Button';

const [isOpen, setIsOpen] = useState(false);

<Modal
  isOpen={isOpen}
  onClose={() => setIsOpen(false)}
  title="Add Employee"
>
  <div className="space-y-4">
    <Input label="Name" />
    <Input label="Email" type="email" />
    
    <div className="flex gap-3 pt-4">
      <Button variant="secondary" onClick={() => setIsOpen(false)}>
        Cancel
      </Button>
      <Button onClick={handleSave}>
        Save
      </Button>
    </div>
  </div>
</Modal>
```

### Form Modal
```tsx
<Modal isOpen={isModalOpen} onClose={() => setIsModalOpen(false)} title="Edit Employee">
  <form className="space-y-4" onSubmit={handleSubmit}>
    <Input
      label="Employee Name"
      value={form.name}
      onChange={(e) => setForm({ ...form, name: e.target.value })}
    />
    <Select
      label="Status"
      value={form.status}
      onChange={(e) => setForm({ ...form, status: e.target.value })}
      options={[
        { value: 'Active', label: 'Active' },
        { value: 'Inactive', label: 'Inactive' }
      ]}
    />
    
    <div className="flex gap-3 pt-4">
      <Button variant="secondary" type="button" onClick={() => setIsModalOpen(false)}>
        Cancel
      </Button>
      <Button type="submit">
        Save Changes
      </Button>
    </div>
  </form>
</Modal>
```

### Confirmation Modal
```tsx
<Modal isOpen={isDeleteOpen} onClose={() => setIsDeleteOpen(false)} title="Confirm Delete">
  <div className="space-y-4">
    <p className="text-gray-700">
      Are you sure you want to delete this employee? This action cannot be undone.
    </p>
    
    <div className="flex gap-3 pt-4">
      <Button variant="secondary" onClick={() => setIsDeleteOpen(false)} className="flex-1">
        Cancel
      </Button>
      <Button variant="destructive" onClick={handleDelete} className="flex-1">
        Delete
      </Button>
    </div>
  </div>
</Modal>
```

---

## Sidebars

### Navigation Sidebar
```tsx
import { 
  LayoutDashboard, 
  Users, 
  Calendar, 
  ClipboardList,
  FileText,
  BarChart3,
  Download
} from 'lucide-react';

<aside className="fixed left-0 top-0 h-full w-64 bg-white border-r border-gray-200">
  {/* Logo */}
  <div className="p-6 border-b border-gray-200">
    <h1 className="text-xl text-gray-900">Admin Portal</h1>
  </div>
  
  {/* Navigation */}
  <nav className="p-4 space-y-2">
    <a 
      href="/dashboard"
      className="flex items-center gap-3 px-3 py-2 rounded-lg bg-blue-50 text-blue-600"
    >
      <LayoutDashboard className="w-5 h-5" />
      <span>Dashboard</span>
    </a>
    
    <a 
      href="/master-data"
      className="flex items-center gap-3 px-3 py-2 rounded-lg text-gray-700 hover:bg-gray-100"
    >
      <Users className="w-5 h-5" />
      <span>Master Data</span>
    </a>
    
    <a 
      href="/attendance"
      className="flex items-center gap-3 px-3 py-2 rounded-lg text-gray-700 hover:bg-gray-100"
    >
      <Calendar className="w-5 h-5" />
      <span>Attendance</span>
    </a>
  </nav>
</aside>
```

---

## Top Bars / Headers

### Page Header
```tsx
<header className="bg-white border-b border-gray-200 px-6 py-4">
  <div className="flex items-center justify-between">
    <div>
      <h1 className="text-gray-900 mb-1">Dashboard</h1>
      <p className="text-sm text-gray-600">Welcome back! Here's what's happening today.</p>
    </div>
    <Button>
      <Plus className="w-4 h-4" />
      Add Employee
    </Button>
  </div>
</header>
```

### Header with Search
```tsx
<header className="bg-white border-b border-gray-200 px-6 py-4">
  <div className="flex items-center justify-between gap-4">
    <h1>Employees</h1>
    
    <div className="flex-1 max-w-md">
      <div className="relative">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400" />
        <input
          type="text"
          placeholder="Search..."
          className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg"
        />
      </div>
    </div>
    
    <Button>Add New</Button>
  </div>
</header>
```

---

## Tabs

### Basic Tabs
```tsx
const [activeTab, setActiveTab] = useState('employees');

<div className="border-b border-gray-200">
  <nav className="flex space-x-8">
    <button
      onClick={() => setActiveTab('employees')}
      className={`pb-4 px-1 border-b-2 transition-colors ${
        activeTab === 'employees'
          ? 'border-blue-600 text-blue-600'
          : 'border-transparent text-gray-600 hover:text-gray-900 hover:border-gray-300'
      }`}
    >
      Employees
    </button>
    
    <button
      onClick={() => setActiveTab('projects')}
      className={`pb-4 px-1 border-b-2 transition-colors ${
        activeTab === 'projects'
          ? 'border-blue-600 text-blue-600'
          : 'border-transparent text-gray-600 hover:text-gray-900 hover:border-gray-300'
      }`}
    >
      Projects
    </button>
  </nav>
</div>
```

### Tabs with Icons and Counts
```tsx
import { Users, FolderKanban, ListChecks } from 'lucide-react';
import { Badge } from './components/ui/Badge';

const tabs = [
  { id: 'employees', label: 'Employees', icon: Users, count: 42 },
  { id: 'projects', label: 'Projects', icon: FolderKanban, count: 8 },
  { id: 'tasks', label: 'Tasks', icon: ListChecks, count: 156 }
];

<div className="border-b border-gray-200">
  <nav className="flex space-x-8">
    {tabs.map((tab) => {
      const Icon = tab.icon;
      const isActive = activeTab === tab.id;
      
      return (
        <button
          key={tab.id}
          onClick={() => setActiveTab(tab.id)}
          className={`flex items-center gap-2 pb-4 px-1 border-b-2 transition-colors ${
            isActive
              ? 'border-blue-600 text-blue-600'
              : 'border-transparent text-gray-600 hover:text-gray-900'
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
```

---

## Date Filters

### Single Date Picker
```tsx
<div>
  <label className="block text-sm text-gray-700 mb-1.5">Date</label>
  <input
    type="date"
    value={selectedDate}
    onChange={(e) => setSelectedDate(e.target.value)}
    className="w-full px-3 py-2 bg-gray-50 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-200 focus:border-blue-400"
  />
</div>
```

### Date Range Picker
```tsx
<div className="grid grid-cols-2 gap-4">
  <div>
    <label className="block text-sm text-gray-700 mb-1.5">Start Date</label>
    <input
      type="date"
      value={startDate}
      onChange={(e) => setStartDate(e.target.value)}
      max={endDate}
      className="w-full px-3 py-2 bg-gray-50 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-200 focus:border-blue-400"
    />
  </div>
  <div>
    <label className="block text-sm text-gray-700 mb-1.5">End Date</label>
    <input
      type="date"
      value={endDate}
      onChange={(e) => setEndDate(e.target.value)}
      min={startDate}
      className="w-full px-3 py-2 bg-gray-50 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-200 focus:border-blue-400"
    />
  </div>
</div>
```

### Date Filter with Presets
```tsx
import { Select } from './components/ui/Select';

<Select
  label="Date Range"
  value={dateRange}
  onChange={(e) => setDateRange(e.target.value)}
  options={[
    { value: 'today', label: 'Today' },
    { value: 'week', label: 'Last 7 Days' },
    { value: 'month', label: 'Last Month' },
    { value: 'quarter', label: 'Last Quarter' },
    { value: 'year', label: 'Last Year' },
    { value: 'custom', label: 'Custom Range' }
  ]}
/>
```

---

## Empty States

### Basic Empty State
```tsx
import { Users } from 'lucide-react';

<div className="text-center py-12">
  <Users className="w-12 h-12 text-gray-400 mx-auto mb-3" />
  <p className="text-gray-600 mb-4">No employees found</p>
  <Button>
    <Plus className="w-4 h-4" />
    Add Employee
  </Button>
</div>
```

### Empty State with Description
```tsx
import { FileText } from 'lucide-react';

<div className="text-center py-16">
  <FileText className="w-16 h-16 text-gray-400 mx-auto mb-4" />
  <h3 className="text-lg text-gray-900 mb-2">No EOD entries yet</h3>
  <p className="text-gray-600 mb-6 max-w-md mx-auto">
    Start tracking your daily work by submitting your first end-of-day report.
  </p>
  <Button>Submit EOD Report</Button>
</div>
```

### Search Empty State
```tsx
import { Search } from 'lucide-react';

<div className="text-center py-12">
  <Search className="w-12 h-12 text-gray-400 mx-auto mb-3" />
  <p className="text-gray-600">No results found for "{searchQuery}"</p>
  <button 
    onClick={() => setSearchQuery('')}
    className="text-blue-600 hover:text-blue-700 text-sm mt-2"
  >
    Clear search
  </button>
</div>
```

---

## Success/Error Messages

### Using Toast Notifications
```tsx
import { toast } from 'sonner';

// Success
const handleSave = () => {
  toast.success('Employee added successfully!');
};

// Error
const handleDelete = () => {
  toast.error('Failed to delete employee');
};

// Info
const handleProcess = () => {
  toast.info('Processing your request...');
};

// Warning
const handleWarning = () => {
  toast.warning('This action requires confirmation');
};

// Custom with action
toast.success('Changes saved', {
  action: {
    label: 'Undo',
    onClick: () => console.log('Undo')
  }
});
```

### Inline Success Message
```tsx
import { CheckCircle2 } from 'lucide-react';

<div className="flex items-center gap-2 text-green-600 bg-green-50 px-4 py-2 rounded-lg">
  <CheckCircle2 className="w-4 h-4" />
  <span className="text-sm">Changes saved successfully</span>
</div>
```

### Inline Error Message
```tsx
import { XCircle } from 'lucide-react';

<div className="flex items-center gap-2 text-red-600 bg-red-50 px-4 py-2 rounded-lg">
  <XCircle className="w-4 h-4" />
  <span className="text-sm">Failed to save changes</span>
</div>
```

---

## Filter Bar

### Complete Filter Bar
```tsx
import { FilterBar } from './components/admin/FilterBar';

<FilterBar
  filters={[
    {
      key: 'status',
      label: 'Status',
      value: statusFilter,
      onChange: setStatusFilter,
      options: [
        { value: 'Active', label: 'Active' },
        { value: 'Inactive', label: 'Inactive' }
      ]
    },
    {
      key: 'date',
      label: 'Date',
      value: dateFilter,
      onChange: setDateFilter,
      type: 'date'
    },
    {
      key: 'search',
      label: 'Search',
      value: searchFilter,
      onChange: setSearchFilter,
      type: 'text'
    }
  ]}
  onClearAll={() => {
    setStatusFilter('');
    setDateFilter('');
    setSearchFilter('');
  }}
/>
```

---

## Loading States

### Skeleton Loader
```tsx
<div className="space-y-4">
  <div className="h-8 bg-gray-200 rounded animate-pulse w-1/4"></div>
  <div className="h-4 bg-gray-200 rounded animate-pulse w-full"></div>
  <div className="h-4 bg-gray-200 rounded animate-pulse w-3/4"></div>
</div>
```

### Loading Spinner
```tsx
<div className="flex items-center justify-center py-12">
  <div className="w-8 h-8 border-4 border-blue-600 border-t-transparent rounded-full animate-spin"></div>
</div>
```

---

*For more examples and detailed API documentation, refer to the individual component files in `/src/app/components`*
