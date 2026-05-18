import { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '../components/ui/card';
import { Button } from '../components/ui/button';
import { Input } from '../components/ui/input';
import { Select } from '../components/ui/select';
import { Badge } from '../components/ui/badge';
import { Modal } from '../components/ui/Modal';
import { StatsCard } from '../components/admin/StatsCard';
import { DataTable, Column } from '../components/admin/DataTable';
import { FilterBar } from '../components/admin/FilterBar';
import { 
  Users, 
  UserCheck, 
  Plus, 
  Search,
  CheckCircle2,
  XCircle,
  AlertTriangle,
  Info,
  Edit2,
  Trash2,
  TrendingUp,
} from 'lucide-react';

// Sample data for table
interface SampleData {
  id: string;
  name: string;
  status: 'Active' | 'Inactive';
  role: string;
}

const sampleData: SampleData[] = [
  { id: '1', name: 'John Doe', status: 'Active', role: 'Admin' },
  { id: '2', name: 'Jane Smith', status: 'Active', role: 'Employee' },
  { id: '3', name: 'Mike Johnson', status: 'Inactive', role: 'Employee' },
];

export default function ComponentShowcase() {
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [inputValue, setInputValue] = useState('');
  const [selectValue, setSelectValue] = useState('');
  const [filterValue, setFilterValue] = useState('');

  const tableColumns: Column<SampleData>[] = [
    { key: 'name', label: 'Name', sortable: true },
    { key: 'role', label: 'Role', sortable: true },
    { 
      key: 'status', 
      label: 'Status', 
      sortable: true,
      render: (row) => (
        <Badge variant={row.status === 'Active' ? 'success' : 'default'}>
          {row.status}
        </Badge>
      )
    },
    {
      key: 'actions',
      label: 'Actions',
      render: (row) => (
        <div className="flex items-center gap-2">
          <button className="p-1.5 text-blue-600 hover:bg-blue-50 rounded">
            <Edit2 className="w-4 h-4" />
          </button>
          <button className="p-1.5 text-red-600 hover:bg-red-50 rounded">
            <Trash2 className="w-4 h-4" />
          </button>
        </div>
      )
    }
  ];

  return (
    <div className="space-y-8 p-6">
      {/* Header */}
      <div>
        <h1 className="text-gray-900 mb-2">Component Showcase</h1>
        <p className="text-gray-600">
          A visual reference of all components in the design system
        </p>
      </div>

      {/* Buttons */}
      <Card>
        <CardHeader>
          <CardTitle>Buttons</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-6">
            <div>
              <h3 className="text-sm text-gray-700 mb-3">Variants</h3>
              <div className="flex flex-wrap gap-3">
                <Button>Primary Button</Button>
                <Button variant="secondary">Secondary Button</Button>
                <Button variant="destructive">Destructive Button</Button>
                <Button variant="ghost">Ghost Button</Button>
                <Button disabled>Disabled Button</Button>
              </div>
            </div>

            <div>
              <h3 className="text-sm text-gray-700 mb-3">Sizes</h3>
              <div className="flex flex-wrap items-center gap-3">
                <Button size="sm">Small</Button>
                <Button size="default">Default</Button>
                <Button size="lg">Large</Button>
              </div>
            </div>

            <div>
              <h3 className="text-sm text-gray-700 mb-3">With Icons</h3>
              <div className="flex flex-wrap gap-3">
                <Button>
                  <Plus className="w-4 h-4" />
                  Add New
                </Button>
                <Button variant="secondary">
                  <Search className="w-4 h-4" />
                  Search
                </Button>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Form Inputs */}
      <Card>
        <CardHeader>
          <CardTitle>Form Inputs</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-6 max-w-md">
            <Input
              label="Text Input"
              placeholder="Enter text..."
              value={inputValue}
              onChange={(e) => setInputValue(e.target.value)}
            />

            <Input
              label="Email Input"
              type="email"
              placeholder="email@example.com"
            />

            <Input
              label="Input with Error"
              placeholder="Enter value..."
              error="This field is required"
            />

            <Input
              label="Disabled Input"
              placeholder="Disabled"
              disabled
            />

            <Select
              label="Select Dropdown"
              value={selectValue}
              onChange={(e) => setSelectValue(e.target.value)}
              options={[
                { value: 'option1', label: 'Option 1' },
                { value: 'option2', label: 'Option 2' },
                { value: 'option3', label: 'Option 3' },
              ]}
            />

            <div>
              <label className="block text-sm text-gray-700 mb-1.5">Date Input</label>
              <input
                type="date"
                className="w-full px-3 py-2 bg-gray-50 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-200 focus:border-blue-400"
              />
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Search Bar */}
      <Card>
        <CardHeader>
          <CardTitle>Search Bar</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="max-w-md">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400" />
              <input
                type="text"
                placeholder="Search..."
                className="w-full pl-10 pr-4 py-2.5 bg-white border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-200 focus:border-blue-400"
              />
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Badges */}
      <Card>
        <CardHeader>
          <CardTitle>Badges / Status Pills</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            <div>
              <h3 className="text-sm text-gray-700 mb-3">Variants</h3>
              <div className="flex flex-wrap gap-3">
                <Badge variant="success">Active</Badge>
                <Badge variant="error">Absent</Badge>
                <Badge variant="warning">Pending</Badge>
                <Badge variant="info">Leave</Badge>
                <Badge variant="default">Inactive</Badge>
              </div>
            </div>

            <div>
              <h3 className="text-sm text-gray-700 mb-3">Attendance Status</h3>
              <div className="flex flex-wrap gap-3">
                <Badge variant="success">Present</Badge>
                <Badge variant="error">Absent</Badge>
                <Badge variant="warning">Half Day</Badge>
                <Badge variant="info">Leave</Badge>
              </div>
            </div>

            <div>
              <h3 className="text-sm text-gray-700 mb-3">Task Status</h3>
              <div className="flex flex-wrap gap-3">
                <Badge variant="success">Completed</Badge>
                <Badge variant="info">In Progress</Badge>
                <Badge variant="warning">Pending</Badge>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Stats Cards */}
      <Card>
        <CardHeader>
          <CardTitle>KPI Widgets / Stats Cards</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
            <StatsCard
              label="Total Users"
              value={42}
              icon={Users}
              color="blue"
              subtitle="Active accounts"
            />
            <StatsCard
              label="Present Today"
              value={38}
              icon={UserCheck}
              color="green"
              subtitle="90% attendance"
            />
            <StatsCard
              label="Performance"
              value="87%"
              icon={TrendingUp}
              color="purple"
              trend={{ value: '5.2%', direction: 'up' }}
            />
            <StatsCard
              label="Pending Tasks"
              value={12}
              icon={AlertTriangle}
              color="yellow"
            />
          </div>
        </CardContent>
      </Card>

      {/* Alerts */}
      <Card>
        <CardHeader>
          <CardTitle>Alerts</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            <div className="bg-green-50 border border-green-200 rounded-lg p-4">
              <div className="flex items-start gap-3">
                <CheckCircle2 className="w-5 h-5 text-green-600 flex-shrink-0" />
                <div>
                  <h3 className="text-gray-900 mb-1">Success</h3>
                  <p className="text-sm text-gray-700">Operation completed successfully!</p>
                </div>
              </div>
            </div>

            <div className="bg-red-50 border border-red-200 rounded-lg p-4">
              <div className="flex items-start gap-3">
                <XCircle className="w-5 h-5 text-red-600 flex-shrink-0" />
                <div>
                  <h3 className="text-gray-900 mb-1">Error</h3>
                  <p className="text-sm text-gray-700">Something went wrong. Please try again.</p>
                </div>
              </div>
            </div>

            <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-4">
              <div className="flex items-start gap-3">
                <AlertTriangle className="w-5 h-5 text-yellow-600 flex-shrink-0" />
                <div>
                  <h3 className="text-gray-900 mb-1">Warning</h3>
                  <p className="text-sm text-gray-700">Please review before proceeding.</p>
                </div>
              </div>
            </div>

            <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
              <div className="flex items-start gap-3">
                <Info className="w-5 h-5 text-blue-600 flex-shrink-0" />
                <div>
                  <h3 className="text-gray-900 mb-1">Information</h3>
                  <p className="text-sm text-gray-700">Here's some helpful information.</p>
                </div>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Filter Bar */}
      <Card>
        <CardHeader>
          <CardTitle>Filter Bar</CardTitle>
        </CardHeader>
        <CardContent>
          <FilterBar
            filters={[
              {
                key: 'status',
                label: 'Status',
                value: filterValue,
                onChange: setFilterValue,
                options: [
                  { value: 'active', label: 'Active' },
                  { value: 'inactive', label: 'Inactive' }
                ]
              },
              {
                key: 'date',
                label: 'Date',
                value: '',
                onChange: () => {},
                type: 'date'
              }
            ]}
            onClearAll={() => setFilterValue('')}
          />
        </CardContent>
      </Card>

      {/* Data Table */}
      <Card>
        <CardHeader>
          <CardTitle>Data Table</CardTitle>
        </CardHeader>
        <CardContent>
          <DataTable
            data={sampleData}
            columns={tableColumns}
            searchKeys={['name', 'role']}
            searchPlaceholder="Search by name or role..."
          />
        </CardContent>
      </Card>

      {/* Tabs */}
      <Card>
        <CardHeader>
          <CardTitle>Tabs</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="border-b border-gray-200">
            <nav className="flex space-x-8">
              <button className="pb-4 px-1 border-b-2 border-blue-600 text-blue-600">
                Active Tab
              </button>
              <button className="pb-4 px-1 border-b-2 border-transparent text-gray-600 hover:text-gray-900">
                Inactive Tab
              </button>
              <button className="pb-4 px-1 border-b-2 border-transparent text-gray-600 hover:text-gray-900">
                Another Tab
              </button>
            </nav>
          </div>
          <div className="pt-4">
            <p className="text-gray-600">Tab content goes here</p>
          </div>
        </CardContent>
      </Card>

      {/* Empty States */}
      <Card>
        <CardHeader>
          <CardTitle>Empty States</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="text-center py-12 border-2 border-dashed border-gray-200 rounded-lg">
            <Users className="w-12 h-12 text-gray-400 mx-auto mb-3" />
            <p className="text-gray-600 mb-4">No data available</p>
            <Button>
              <Plus className="w-4 h-4" />
              Add New Item
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* Modal */}
      <Card>
        <CardHeader>
          <CardTitle>Modal</CardTitle>
        </CardHeader>
        <CardContent>
          <Button onClick={() => setIsModalOpen(true)}>Open Modal</Button>
        </CardContent>
      </Card>

      <Modal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        title="Example Modal"
      >
        <div className="space-y-4">
          <p className="text-gray-700">This is a modal dialog example.</p>
          <Input label="Name" placeholder="Enter name..." />
          <Select
            label="Option"
            value=""
            onChange={() => {}}
            options={[
              { value: '1', label: 'Option 1' },
              { value: '2', label: 'Option 2' }
            ]}
          />
          
          <div className="flex gap-3 pt-4">
            <Button variant="secondary" onClick={() => setIsModalOpen(false)} className="flex-1">
              Cancel
            </Button>
            <Button onClick={() => setIsModalOpen(false)} className="flex-1">
              Save
            </Button>
          </div>
        </div>
      </Modal>

      {/* Typography */}
      <Card>
        <CardHeader>
          <CardTitle>Typography</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            <div>
              <h1 className="text-gray-900">Heading 1 (h1)</h1>
              <p className="text-sm text-gray-600">text-2xl, font-medium</p>
            </div>
            <div>
              <h2 className="text-gray-900">Heading 2 (h2)</h2>
              <p className="text-sm text-gray-600">text-xl, font-medium</p>
            </div>
            <div>
              <h3 className="text-gray-900">Heading 3 (h3)</h3>
              <p className="text-sm text-gray-600">text-lg, font-medium</p>
            </div>
            <div>
              <p className="text-gray-900">Body text (p)</p>
              <p className="text-sm text-gray-600">text-base, font-normal</p>
            </div>
            <div>
              <p className="text-sm text-gray-600">Small text</p>
              <p className="text-sm text-gray-600">text-sm, font-normal</p>
            </div>
            <div>
              <p className="text-xs text-gray-500">Extra small text</p>
              <p className="text-sm text-gray-600">text-xs, font-normal</p>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Color Palette */}
      <Card>
        <CardHeader>
          <CardTitle>Color Palette</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-6">
            <div>
              <h3 className="text-sm text-gray-700 mb-3">Primary (Blue)</h3>
              <div className="grid grid-cols-10 gap-2">
                {[50, 100, 200, 300, 400, 500, 600, 700, 800, 900].map(shade => (
                  <div key={shade} className="space-y-1">
                    <div className={`h-12 bg-blue-${shade} rounded border border-gray-200`}></div>
                    <p className="text-xs text-gray-600 text-center">{shade}</p>
                  </div>
                ))}
              </div>
            </div>

            <div>
              <h3 className="text-sm text-gray-700 mb-3">Success (Green)</h3>
              <div className="grid grid-cols-10 gap-2">
                {[50, 100, 200, 300, 400, 500, 600, 700, 800, 900].map(shade => (
                  <div key={shade} className="space-y-1">
                    <div className={`h-12 bg-green-${shade} rounded border border-gray-200`}></div>
                    <p className="text-xs text-gray-600 text-center">{shade}</p>
                  </div>
                ))}
              </div>
            </div>

            <div>
              <h3 className="text-sm text-gray-700 mb-3">Error (Red)</h3>
              <div className="grid grid-cols-10 gap-2">
                {[50, 100, 200, 300, 400, 500, 600, 700, 800, 900].map(shade => (
                  <div key={shade} className="space-y-1">
                    <div className={`h-12 bg-red-${shade} rounded border border-gray-200`}></div>
                    <p className="text-xs text-gray-600 text-center">{shade}</p>
                  </div>
                ))}
              </div>
            </div>

            <div>
              <h3 className="text-sm text-gray-700 mb-3">Warning (Yellow)</h3>
              <div className="grid grid-cols-10 gap-2">
                {[50, 100, 200, 300, 400, 500, 600, 700, 800, 900].map(shade => (
                  <div key={shade} className="space-y-1">
                    <div className={`h-12 bg-yellow-${shade} rounded border border-gray-200`}></div>
                    <p className="text-xs text-gray-600 text-center">{shade}</p>
                  </div>
                ))}
              </div>
            </div>

            <div>
              <h3 className="text-sm text-gray-700 mb-3">Neutral (Gray)</h3>
              <div className="grid grid-cols-10 gap-2">
                {[50, 100, 200, 300, 400, 500, 600, 700, 800, 900].map(shade => (
                  <div key={shade} className="space-y-1">
                    <div className={`h-12 bg-gray-${shade} rounded border border-gray-200`}></div>
                    <p className="text-xs text-gray-600 text-center">{shade}</p>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Spacing */}
      <Card>
        <CardHeader>
          <CardTitle>Spacing Scale</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-3">
            {[1, 2, 3, 4, 5, 6, 8, 10, 12, 16].map(size => (
              <div key={size} className="flex items-center gap-4">
                <span className="text-sm text-gray-600 w-12">space-{size}</span>
                <div className={`h-8 bg-blue-600 rounded`} style={{ width: `${size * 4}px` }}></div>
                <span className="text-xs text-gray-500">{size * 4}px</span>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
