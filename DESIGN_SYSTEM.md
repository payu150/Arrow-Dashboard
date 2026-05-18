# Employee & Admin Management System - Design System

## 📋 Table of Contents
1. [Overview](#overview)
2. [Design Tokens](#design-tokens)
3. [Typography](#typography)
4. [Color System](#color-system)
5. [Spacing System](#spacing-system)
6. [Components](#components)
7. [Patterns](#patterns)
8. [Developer Handoff](#developer-handoff)

---

## Overview

This design system provides a comprehensive set of reusable components and patterns for the Employee & Admin Management System. Built with React, TypeScript, and Tailwind CSS, it follows modern SaaS UI principles with a clean, professional light theme.

### Tech Stack
- **Framework**: React 18.3+
- **Language**: TypeScript
- **Styling**: Tailwind CSS v4
- **Icons**: Lucide React
- **State**: React Hooks
- **Backend Ready**: Supabase integration ready

---

## Design Tokens

### Color Palette

#### Primary Colors
```css
--blue-50: #EFF6FF
--blue-100: #DBEAFE
--blue-200: #BFDBFE
--blue-300: #93C5FD
--blue-400: #60A5FA
--blue-500: #3B82F6
--blue-600: #2563EB  /* Primary Blue */
--blue-700: #1D4ED8
--blue-800: #1E40AF
--blue-900: #1E3A8A
```

#### Semantic Colors

**Success / Present / Active**
```css
--green-50: #F0FDF4
--green-100: #DCFCE7
--green-600: #16A34A
--green-700: #15803D
```

**Error / Absent / Danger**
```css
--red-50: #FEF2F2
--red-100: #FEE2E2
--red-600: #DC2626
--red-700: #B91C1C
```

**Warning / Pending / Half Day**
```css
--yellow-50: #FEFCE8
--yellow-100: #FEF9C3
--yellow-600: #CA8A04
--yellow-700: #A16207
```

**Info / Leave**
```css
--blue-50: #EFF6FF
--blue-600: #2563EB
```

**Neutral / Inactive**
```css
--gray-50: #F9FAFB
--gray-100: #F3F4F6
--gray-200: #E5E7EB
--gray-300: #D1D5DB
--gray-400: #9CA3AF
--gray-500: #6B7280
--gray-600: #4B5563
--gray-700: #374151
--gray-800: #1F2937
--gray-900: #111827
```

### Status Color Mapping

| Status | Background | Text | Border | Use Case |
|--------|------------|------|--------|----------|
| Present | `bg-green-50` | `text-green-600` | `border-green-200` | Attendance |
| Absent | `bg-red-50` | `text-red-600` | `border-red-200` | Attendance |
| Half Day | `bg-yellow-50` | `text-yellow-600` | `border-yellow-200` | Attendance |
| Leave | `bg-blue-50` | `text-blue-600` | `border-blue-200` | Attendance |
| Active | `bg-green-50` | `text-green-600` | `border-green-200` | General Status |
| Inactive | `bg-gray-50` | `text-gray-600` | `border-gray-200` | General Status |
| Completed | `bg-green-50` | `text-green-600` | `border-green-200` | Tasks |
| In Progress | `bg-blue-50` | `text-blue-600` | `border-blue-200` | Tasks |
| Pending | `bg-yellow-50` | `text-yellow-600` | `border-yellow-200` | General Status |
| Missing EOD | `bg-red-50` | `text-red-600` | `border-red-200` | EOD Reports |
| Submitted | `bg-green-50` | `text-green-600` | `border-green-200` | EOD Reports |

---

## Typography

### Font Family
- Primary: System UI fonts (inherited from Tailwind defaults)
- Fallback: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif

### Font Sizes
```css
text-xs: 0.75rem (12px)    /* Small labels, captions */
text-sm: 0.875rem (14px)   /* Body text, table cells */
text-base: 1rem (16px)     /* Default body, inputs */
text-lg: 1.125rem (18px)   /* Subheadings */
text-xl: 1.25rem (20px)    /* Section headers */
text-2xl: 1.5rem (24px)    /* Page titles */
text-3xl: 1.875rem (30px)  /* Large numbers in KPIs */
```

### Font Weights
```css
font-normal: 400   /* Body text */
font-medium: 500   /* Headings, labels, buttons */
font-semibold: 600 /* Emphasis */
font-bold: 700     /* Strong emphasis */
```

### Line Heights
```css
leading-tight: 1.25
leading-normal: 1.5
leading-relaxed: 1.625
```

---

## Spacing System

### Spacing Scale (Tailwind)
```
0: 0px
1: 4px
2: 8px
3: 12px
4: 16px
5: 20px
6: 24px
8: 32px
10: 40px
12: 48px
16: 64px
20: 80px
24: 96px
```

### Common Spacing Patterns
- **Component Padding**: `p-4` or `p-6`
- **Card Padding**: `p-6`
- **Section Spacing**: `space-y-6`
- **Form Field Gap**: `space-y-4`
- **Button Padding**: `px-4 py-2`
- **Icon Margin**: `gap-2` or `gap-3`

---

## Components

### 1. Buttons

**Location**: `/src/app/components/ui/Button.tsx`

**Variants**:
```tsx
// Primary Button
<Button>Save Changes</Button>

// Secondary Button
<Button variant="secondary">Cancel</Button>

// Destructive Button
<Button variant="destructive">Delete</Button>

// Ghost Button
<Button variant="ghost">View More</Button>

// With Icon
<Button>
  <Plus className="w-4 h-4" />
  Add New
</Button>
```

**Sizes**: `sm`, `default`, `lg`

**States**: Default, Hover, Active, Disabled, Loading

---

### 2. Text Inputs

**Location**: `/src/app/components/ui/Input.tsx`

**Usage**:
```tsx
<Input
  label="Employee Name"
  placeholder="Enter name"
  value={value}
  onChange={(e) => setValue(e.target.value)}
  error="This field is required"
/>
```

**Props**:
- `label`: string
- `placeholder`: string
- `error`: string (shows error state)
- `disabled`: boolean
- `type`: text, email, password, number, date

---

### 3. Select Dropdowns

**Location**: `/src/app/components/ui/Select.tsx`

**Usage**:
```tsx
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

---

### 4. Search Bars

**Pattern**:
```tsx
<div className="relative">
  <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400" />
  <input
    type="text"
    placeholder="Search..."
    className="w-full pl-10 pr-4 py-2.5 bg-white border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-200 focus:border-blue-400"
  />
</div>
```

---

### 5. Tables

**Location**: `/src/app/components/admin/DataTable.tsx`

**Features**:
- Sortable columns
- Search/filter
- Pagination
- Row actions
- Empty states

**Usage**:
```tsx
<DataTable
  data={records}
  columns={columns}
  searchKeys={['name', 'email']}
  searchPlaceholder="Search employees..."
/>
```

**Column Definition**:
```tsx
const columns: Column<Employee>[] = [
  { 
    key: 'name', 
    label: 'Name', 
    sortable: true 
  },
  { 
    key: 'status', 
    label: 'Status',
    render: (row) => <Badge variant="success">{row.status}</Badge>
  }
];
```

---

### 6. Cards

**Location**: `/src/app/components/ui/Card.tsx`

**Usage**:
```tsx
<Card>
  <CardHeader>
    <CardTitle>Title</CardTitle>
  </CardHeader>
  <CardContent>
    Content goes here
  </CardContent>
</Card>
```

**Variants**:
- Default card with shadow
- Bordered card
- Hover card with transition

---

### 7. KPI Widgets / Stats Cards

**Location**: `/src/app/components/admin/StatsCard.tsx`

**Usage**:
```tsx
<StatsCard
  label="Total Employees"
  value={42}
  icon={Users}
  color="blue"
  subtitle="Active staff"
  trend={{ value: '12%', direction: 'up' }}
/>
```

**Colors**: blue, green, red, yellow, purple, gray

---

### 8. Badges / Status Pills

**Location**: `/src/app/components/ui/Badge.tsx`

**Variants**:
```tsx
<Badge variant="success">Active</Badge>
<Badge variant="error">Absent</Badge>
<Badge variant="warning">Pending</Badge>
<Badge variant="info">Leave</Badge>
<Badge variant="default">Inactive</Badge>
```

---

### 9. Alerts

**Pattern**:
```tsx
<div className="bg-yellow-50 border border-yellow-200 rounded-lg p-4">
  <div className="flex items-start gap-3">
    <AlertTriangle className="w-5 h-5 text-yellow-600" />
    <div>
      <h3 className="text-gray-900 mb-1">Warning</h3>
      <p className="text-sm text-gray-700">Message here</p>
    </div>
  </div>
</div>
```

**Types**: Success, Error, Warning, Info

---

### 10. Modals

**Location**: `/src/app/components/ui/Modal.tsx`

**Usage**:
```tsx
<Modal
  isOpen={isOpen}
  onClose={() => setIsOpen(false)}
  title="Add Employee"
>
  <div className="space-y-4">
    {/* Modal content */}
    <Button onClick={handleSave}>Save</Button>
  </div>
</Modal>
```

---

### 11. Sidebars

**Pattern**: Fixed sidebar with navigation items

```tsx
<aside className="fixed left-0 top-0 h-full w-64 bg-white border-r border-gray-200">
  <nav className="p-4 space-y-2">
    <a className="flex items-center gap-3 px-3 py-2 rounded-lg hover:bg-gray-100">
      <Icon className="w-5 h-5" />
      <span>Dashboard</span>
    </a>
  </nav>
</aside>
```

---

### 12. Top Bars / Headers

**Pattern**:
```tsx
<header className="bg-white border-b border-gray-200 px-6 py-4">
  <div className="flex items-center justify-between">
    <h1>Page Title</h1>
    <Button>Action</Button>
  </div>
</header>
```

---

### 13. Tabs

**Pattern**:
```tsx
<div className="border-b border-gray-200">
  <nav className="flex space-x-8">
    <button className="pb-4 px-1 border-b-2 border-blue-600 text-blue-600">
      Active Tab
    </button>
    <button className="pb-4 px-1 border-b-2 border-transparent text-gray-600">
      Inactive Tab
    </button>
  </nav>
</div>
```

---

### 14. Date Filters

**Location**: `/src/app/components/admin/FilterBar.tsx`

**Usage**:
```tsx
<input
  type="date"
  value={date}
  onChange={(e) => setDate(e.target.value)}
  className="px-3 py-2 bg-gray-50 border border-gray-300 rounded-lg"
/>
```

---

### 15. Empty States

**Pattern**:
```tsx
<div className="text-center py-12">
  <Icon className="w-12 h-12 text-gray-400 mx-auto mb-3" />
  <p className="text-gray-600 mb-4">No data available</p>
  <Button>Add New Item</Button>
</div>
```

---

### 16. Success/Error Messages

**Using Sonner Toast**:
```tsx
import { toast } from 'sonner';

// Success
toast.success('Employee added successfully!');

// Error
toast.error('Failed to save changes');

// Info
toast.info('Processing your request...');
```

---

## Patterns

### Form Pattern

```tsx
<Card>
  <CardHeader>
    <CardTitle>Form Title</CardTitle>
  </CardHeader>
  <CardContent>
    <form className="space-y-4" onSubmit={handleSubmit}>
      <Input label="Name" value={name} onChange={setName} />
      <Select label="Status" value={status} onChange={setStatus} />
      
      <div className="flex gap-3 pt-4">
        <Button variant="secondary" type="button">Cancel</Button>
        <Button type="submit">Save</Button>
      </div>
    </form>
  </CardContent>
</Card>
```

### Filter Bar Pattern

```tsx
<FilterBar
  filters={[
    {
      key: 'status',
      label: 'Status',
      value: statusFilter,
      onChange: setStatusFilter,
      options: [
        { value: 'active', label: 'Active' },
        { value: 'inactive', label: 'Inactive' }
      ]
    }
  ]}
  onClearAll={handleClearFilters}
/>
```

### Dashboard Layout Pattern

```tsx
<div className="space-y-6">
  {/* Header */}
  <div className="flex items-center justify-between">
    <div>
      <h1>Page Title</h1>
      <p className="text-sm text-gray-600">Description</p>
    </div>
    <Button>Primary Action</Button>
  </div>

  {/* KPI Cards */}
  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
    <StatsCard {...stats} />
  </div>

  {/* Main Content */}
  <Card>
    <CardContent>
      <DataTable {...tableProps} />
    </CardContent>
  </Card>
</div>
```

### CRUD Operations Pattern

```tsx
// List with Actions
<DataTable
  columns={[
    ...dataColumns,
    {
      key: 'actions',
      label: 'Actions',
      render: (row) => (
        <div className="flex items-center gap-2">
          <button onClick={() => handleEdit(row)}>
            <Edit2 className="w-4 h-4" />
          </button>
          <button onClick={() => handleDelete(row.id)}>
            <Trash2 className="w-4 h-4" />
          </button>
        </div>
      )
    }
  ]}
/>

// Add/Edit Modal
<Modal isOpen={isModalOpen} title={mode === 'add' ? 'Add' : 'Edit'}>
  <form className="space-y-4">
    <Input label="Field" value={value} onChange={setValue} />
    <Button onClick={handleSave}>Save</Button>
  </form>
</Modal>
```

---

## Developer Handoff

### File Structure
```
/src
  /app
    /components
      /admin          # Admin-specific components
        DataTable.tsx
        FilterBar.tsx
        StatsCard.tsx
      /ui             # Base UI components
        Button.tsx
        Input.tsx
        Select.tsx
        Card.tsx
        Badge.tsx
        Modal.tsx
      /layout
        Sidebar.tsx
        TopBar.tsx
    /pages
      /admin          # Admin pages
      /employee       # Employee pages
    /data
      mockData.ts     # Mock data (replace with Supabase)
    /contexts
      AuthContext.tsx # Authentication
  /styles
    theme.css         # Design tokens
```

### Supabase Integration Guide

#### 1. Database Schema (Supabase)

```sql
-- Employees Table
CREATE TABLE employees (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  name TEXT NOT NULL,
  employee_code TEXT UNIQUE NOT NULL,
  email TEXT UNIQUE NOT NULL,
  role TEXT CHECK (role IN ('Admin', 'Employee')),
  status TEXT CHECK (status IN ('Active', 'Inactive')),
  created_at TIMESTAMP DEFAULT NOW()
);

-- Projects Table
CREATE TABLE projects (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  name TEXT NOT NULL,
  status TEXT CHECK (status IN ('Active', 'Inactive')),
  created_at TIMESTAMP DEFAULT NOW()
);

-- Tasks Table
CREATE TABLE tasks (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  project_id UUID REFERENCES projects(id),
  name TEXT NOT NULL,
  type TEXT CHECK (type IN ('Measurable', 'Non-Measurable')),
  target INTEGER,
  status TEXT CHECK (status IN ('Active', 'Inactive')),
  created_at TIMESTAMP DEFAULT NOW()
);

-- Attendance Table
CREATE TABLE attendance (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  employee_id UUID REFERENCES employees(id),
  date DATE NOT NULL,
  status TEXT CHECK (status IN ('Present', 'Absent', 'Half Day', 'Leave')),
  created_at TIMESTAMP DEFAULT NOW(),
  UNIQUE(employee_id, date)
);

-- Task Assignments Table
CREATE TABLE task_assignments (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  employee_id UUID REFERENCES employees(id),
  project_id UUID REFERENCES projects(id),
  task_id UUID REFERENCES tasks(id),
  duration TEXT,
  start_date DATE,
  end_date DATE,
  status TEXT CHECK (status IN ('Active', 'Completed')),
  created_at TIMESTAMP DEFAULT NOW()
);

-- EOD Entries Table
CREATE TABLE eod_entries (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  employee_id UUID REFERENCES employees(id),
  date DATE NOT NULL,
  project_id UUID REFERENCES projects(id),
  task_id UUID REFERENCES tasks(id),
  time_spent NUMERIC,
  count INTEGER,
  comment TEXT,
  status TEXT CHECK (status IN ('Submitted', 'Missing')),
  is_locked BOOLEAN DEFAULT FALSE,
  created_at TIMESTAMP DEFAULT NOW()
);
```

#### 2. Replace Mock Data

```tsx
// Before (Mock Data)
import { mockEmployees } from './data/mockData';

// After (Supabase)
import { supabase } from './lib/supabase';

const { data: employees, error } = await supabase
  .from('employees')
  .select('*')
  .eq('status', 'Active');
```

#### 3. Authentication Setup

```tsx
// Set up Supabase Auth
const { data, error } = await supabase.auth.signInWithPassword({
  email: 'user@example.com',
  password: 'password'
});
```

### Component Props Documentation

Each component includes TypeScript interfaces:

```tsx
interface ButtonProps {
  variant?: 'primary' | 'secondary' | 'destructive' | 'ghost';
  size?: 'sm' | 'default' | 'lg';
  disabled?: boolean;
  children: ReactNode;
  onClick?: () => void;
}
```

### Responsive Breakpoints

```css
sm: 640px   /* Mobile landscape */
md: 768px   /* Tablet */
lg: 1024px  /* Desktop */
xl: 1280px  /* Large desktop */
2xl: 1536px /* Extra large */
```

### Grid Patterns

```tsx
// Responsive grid for cards/stats
className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6"

// Two-column layout
className="grid grid-cols-1 lg:grid-cols-2 gap-6"

// Three-column layout
className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6"
```

---

## Accessibility

- All interactive elements have focus states
- Color contrast meets WCAG AA standards
- Semantic HTML elements used
- ARIA labels where needed
- Keyboard navigation supported
- Screen reader friendly

---

## Browser Support

- Chrome (latest)
- Firefox (latest)
- Safari (latest)
- Edge (latest)

---

## Next Steps for Development

1. **Replace Mock Data**: Swap `mockData.ts` with Supabase queries
2. **Add Authentication**: Implement full auth with Supabase Auth
3. **Add Validation**: Form validation with react-hook-form
4. **Add Real-time**: Supabase real-time subscriptions for live updates
5. **Add File Upload**: For employee profile pictures
6. **Add Notifications**: Email/push notifications
7. **Add Analytics**: Track usage and performance
8. **Add Export**: Real CSV/PDF export functionality

---

## Support & Resources

- **Tailwind Docs**: https://tailwindcss.com
- **Lucide Icons**: https://lucide.dev
- **Supabase Docs**: https://supabase.com/docs
- **React Docs**: https://react.dev

---

*Last Updated: April 16, 2026*
