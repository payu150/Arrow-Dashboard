# Developer Quick Start Guide

## 🚀 Getting Started

### Prerequisites
- Node.js 18+ 
- npm or pnpm
- Basic knowledge of React and TypeScript

### Installation

```bash
# Install dependencies
npm install

# Start development server
npm run dev

# Build for production
npm run build
```

---

## 📁 Project Structure

```
/src
  /app
    /components
      /ui              # Base reusable components
        Button.tsx
        Input.tsx
        Select.tsx
        Card.tsx
        Badge.tsx
        Modal.tsx
        Table.tsx
      /admin           # Admin-specific components
        DataTable.tsx  # Enhanced table with sorting/filtering
        FilterBar.tsx  # Multi-filter component
        StatsCard.tsx  # KPI widget
      /layout
        Sidebar.tsx
        TopBar.tsx
    /pages
      /admin
        Dashboard.tsx
        MasterData.tsx
        Attendance.tsx
        TaskAssignment.tsx
        EODMonitoring.tsx
        PerformanceReport.tsx
        Export.tsx
      /employee
        Dashboard.tsx
        MyTasks.tsx
        EODEntry.tsx
        History.tsx
      ComponentShowcase.tsx  # Visual component reference
    /contexts
      AuthContext.tsx  # Authentication state
    /data
      mockData.ts      # Mock data (replace with Supabase)
    /lib
      utils.ts         # Utility functions
    routes.tsx         # React Router configuration
    App.tsx            # Main app component
  /styles
    theme.css          # Design tokens
    design-tokens.css  # Detailed token definitions
```

---

## 🎨 Using Components

### 1. Import Components

```tsx
// UI Components
import { Button } from './components/ui/Button';
import { Input } from './components/ui/Input';
import { Card, CardContent, CardHeader, CardTitle } from './components/ui/Card';
import { Badge } from './components/ui/Badge';

// Admin Components
import { DataTable, Column } from './components/admin/DataTable';
import { StatsCard } from './components/admin/StatsCard';
import { FilterBar } from './components/admin/FilterBar';

// Icons
import { Plus, Edit2, Trash2, Users } from 'lucide-react';
```

### 2. Build a Simple Page

```tsx
import { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from './components/ui/Card';
import { Button } from './components/ui/Button';
import { StatsCard } from './components/admin/StatsCard';
import { Users, UserCheck } from 'lucide-react';

export default function MyPage() {
  const [count, setCount] = useState(0);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1>My Page</h1>
          <p className="text-sm text-gray-600">Description</p>
        </div>
        <Button onClick={() => setCount(count + 1)}>
          Increment
        </Button>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <StatsCard
          label="Total Count"
          value={count}
          icon={Users}
          color="blue"
        />
      </div>

      {/* Main Content */}
      <Card>
        <CardHeader>
          <CardTitle>Content</CardTitle>
        </CardHeader>
        <CardContent>
          <p>Your content here</p>
        </CardContent>
      </Card>
    </div>
  );
}
```

### 3. Build a Form

```tsx
import { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from './components/ui/Card';
import { Button } from './components/ui/Button';
import { Input } from './components/ui/Input';
import { Select } from './components/ui/Select';
import { toast } from 'sonner';

export default function MyForm() {
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    status: 'active'
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    console.log('Form submitted:', formData);
    toast.success('Form submitted successfully!');
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle>Add Employee</CardTitle>
      </CardHeader>
      <CardContent>
        <form onSubmit={handleSubmit} className="space-y-4">
          <Input
            label="Name"
            value={formData.name}
            onChange={(e) => setFormData({ ...formData, name: e.target.value })}
            placeholder="Enter name"
            required
          />

          <Input
            label="Email"
            type="email"
            value={formData.email}
            onChange={(e) => setFormData({ ...formData, email: e.target.value })}
            placeholder="email@example.com"
            required
          />

          <Select
            label="Status"
            value={formData.status}
            onChange={(e) => setFormData({ ...formData, status: e.target.value })}
            options={[
              { value: 'active', label: 'Active' },
              { value: 'inactive', label: 'Inactive' }
            ]}
          />

          <div className="flex gap-3 pt-4">
            <Button variant="secondary" type="button">
              Cancel
            </Button>
            <Button type="submit">
              Save
            </Button>
          </div>
        </form>
      </CardContent>
    </Card>
  );
}
```

### 4. Build a Table

```tsx
import { DataTable, Column } from './components/admin/DataTable';
import { Badge } from './components/ui/Badge';

interface Employee {
  id: string;
  name: string;
  email: string;
  status: 'Active' | 'Inactive';
}

const employees: Employee[] = [
  { id: '1', name: 'John Doe', email: 'john@example.com', status: 'Active' },
  { id: '2', name: 'Jane Smith', email: 'jane@example.com', status: 'Active' },
];

const columns: Column<Employee>[] = [
  { key: 'name', label: 'Name', sortable: true },
  { key: 'email', label: 'Email', sortable: true },
  { 
    key: 'status', 
    label: 'Status',
    render: (row) => (
      <Badge variant={row.status === 'Active' ? 'success' : 'default'}>
        {row.status}
      </Badge>
    )
  }
];

export default function EmployeeList() {
  return (
    <DataTable
      data={employees}
      columns={columns}
      searchKeys={['name', 'email']}
      searchPlaceholder="Search employees..."
    />
  );
}
```

---

## 🎯 Common Patterns

### Dashboard Layout

```tsx
<div className="space-y-6">
  {/* Header */}
  <div className="flex items-center justify-between">
    <div>
      <h1>Dashboard</h1>
      <p className="text-sm text-gray-600">Overview</p>
    </div>
    <Button>Action</Button>
  </div>

  {/* KPI Grid */}
  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
    <StatsCard {...statsProps} />
  </div>

  {/* Content Grid */}
  <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
    <Card>...</Card>
    <Card>...</Card>
  </div>
</div>
```

### Modal Form

```tsx
import { Modal } from './components/ui/Modal';

const [isOpen, setIsOpen] = useState(false);

<Modal isOpen={isOpen} onClose={() => setIsOpen(false)} title="Add Item">
  <form className="space-y-4">
    <Input label="Name" />
    <Select label="Type" options={...} />
    
    <div className="flex gap-3 pt-4">
      <Button variant="secondary" onClick={() => setIsOpen(false)}>
        Cancel
      </Button>
      <Button type="submit">Save</Button>
    </div>
  </form>
</Modal>
```

### CRUD Operations

```tsx
import { useState } from 'react';
import { toast } from 'sonner';

const [items, setItems] = useState<Item[]>([]);
const [isModalOpen, setIsModalOpen] = useState(false);
const [selectedItem, setSelectedItem] = useState<Item | null>(null);

// Create
const handleCreate = (newItem: Item) => {
  setItems([...items, { ...newItem, id: Date.now().toString() }]);
  toast.success('Item created!');
  setIsModalOpen(false);
};

// Update
const handleUpdate = (id: string, updates: Partial<Item>) => {
  setItems(items.map(item => 
    item.id === id ? { ...item, ...updates } : item
  ));
  toast.success('Item updated!');
};

// Delete
const handleDelete = (id: string) => {
  if (confirm('Are you sure?')) {
    setItems(items.filter(item => item.id !== id));
    toast.success('Item deleted!');
  }
};
```

---

## 🔌 Supabase Integration

### 1. Install Supabase

```bash
npm install @supabase/supabase-js
```

### 2. Create Supabase Client

```tsx
// /src/lib/supabase.ts
import { createClient } from '@supabase/supabase-js';

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL;
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY;

export const supabase = createClient(supabaseUrl, supabaseAnonKey);
```

### 3. Replace Mock Data

```tsx
// Before (Mock Data)
import { mockEmployees } from './data/mockData';
const employees = mockEmployees;

// After (Supabase)
import { supabase } from './lib/supabase';
import { useEffect, useState } from 'react';

const [employees, setEmployees] = useState([]);
const [loading, setLoading] = useState(true);

useEffect(() => {
  async function fetchEmployees() {
    const { data, error } = await supabase
      .from('employees')
      .select('*')
      .eq('status', 'Active');
    
    if (error) {
      console.error('Error fetching employees:', error);
      toast.error('Failed to load employees');
    } else {
      setEmployees(data || []);
    }
    setLoading(false);
  }
  
  fetchEmployees();
}, []);
```

### 4. CRUD with Supabase

```tsx
// Create
const handleCreate = async (newEmployee) => {
  const { data, error } = await supabase
    .from('employees')
    .insert([newEmployee])
    .select();
  
  if (error) {
    toast.error('Failed to create employee');
  } else {
    setEmployees([...employees, ...data]);
    toast.success('Employee created!');
  }
};

// Update
const handleUpdate = async (id, updates) => {
  const { error } = await supabase
    .from('employees')
    .update(updates)
    .eq('id', id);
  
  if (error) {
    toast.error('Failed to update employee');
  } else {
    setEmployees(employees.map(emp => 
      emp.id === id ? { ...emp, ...updates } : emp
    ));
    toast.success('Employee updated!');
  }
};

// Delete
const handleDelete = async (id) => {
  const { error } = await supabase
    .from('employees')
    .delete()
    .eq('id', id);
  
  if (error) {
    toast.error('Failed to delete employee');
  } else {
    setEmployees(employees.filter(emp => emp.id !== id));
    toast.success('Employee deleted!');
  }
};

// Read with filters
const { data } = await supabase
  .from('employees')
  .select('*')
  .eq('status', 'Active')
  .order('name', { ascending: true });
```

### 5. Authentication

```tsx
// Sign In
const handleSignIn = async (email: string, password: string) => {
  const { data, error } = await supabase.auth.signInWithPassword({
    email,
    password,
  });
  
  if (error) {
    toast.error('Login failed');
  } else {
    // User is signed in
    navigate('/dashboard');
  }
};

// Sign Out
const handleSignOut = async () => {
  await supabase.auth.signOut();
  navigate('/login');
};

// Get Current User
const { data: { user } } = await supabase.auth.getUser();
```

---

## 🎨 Styling Guidelines

### Tailwind Classes

```tsx
// Colors
text-gray-900      // Primary text
text-gray-600      // Secondary text
text-gray-500      // Tertiary text
bg-white           // Card background
bg-gray-50         // Input background

// Spacing
space-y-6          // Vertical spacing between sections
gap-6              // Grid gap
p-6                // Card padding
px-4 py-2          // Button padding

// Borders
border border-gray-200       // Card border
rounded-lg                   // Border radius
focus:ring-2 focus:ring-blue-200  // Focus state

// Responsive
grid-cols-1 md:grid-cols-2 lg:grid-cols-4  // Responsive grid
```

### Status Colors

```tsx
// Always use these mappings
Present/Active/Completed -> green (success)
Absent/Missing EOD -> red (error)
Half Day/Pending -> yellow (warning)
Leave/Info -> blue (info)
Inactive -> gray (default)
```

---

## 🧪 Testing Component Showcase

Visit `/component-showcase` (add to routes) to see all components in action:

```tsx
// In routes.tsx
{
  path: '/component-showcase',
  Component: ComponentShowcase,
}
```

---

## 📚 Resources

- **Design System**: See `/DESIGN_SYSTEM.md`
- **Component Examples**: See `/COMPONENT_EXAMPLES.md`
- **Tailwind Docs**: https://tailwindcss.com
- **Lucide Icons**: https://lucide.dev
- **Supabase Docs**: https://supabase.com/docs
- **React Router**: https://reactrouter.com

---

## 🐛 Common Issues

### Issue: Component not found
**Solution**: Check import path is correct. Use relative imports for local components.

### Issue: Styles not applying
**Solution**: Ensure Tailwind classes are spelled correctly. Check `theme.css` is imported.

### Issue: Supabase not connecting
**Solution**: Check environment variables are set correctly in `.env.local`:
```
VITE_SUPABASE_URL=your-project-url
VITE_SUPABASE_ANON_KEY=your-anon-key
```

### Issue: Table not sorting
**Solution**: Ensure column has `sortable: true` property.

---

## 📝 Next Steps

1. ✅ Familiarize yourself with the component library
2. ✅ Review the design system documentation
3. ✅ Set up Supabase project
4. ✅ Replace mock data with Supabase queries
5. ✅ Implement authentication
6. ✅ Add form validation
7. ✅ Add real-time updates
8. ✅ Deploy to production

---

**Happy Coding! 🚀**
