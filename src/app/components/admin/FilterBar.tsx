import { ReactNode } from 'react';
import { Filter, X } from 'lucide-react';

interface FilterItem {
  key: string;
  label: string;
  value: string;
  onChange: (value: string) => void;
  options?: { value: string; label: string }[];
  type?: 'select' | 'date' | 'text';
}

interface FilterBarProps {
  filters: FilterItem[];
  onClearAll?: () => void;
  rightContent?: ReactNode;
}

export function FilterBar({ filters, onClearAll, rightContent }: FilterBarProps) {
  const hasActiveFilters = filters.some(f => f.value);

  return (
    <div className="bg-white border border-gray-200 rounded-lg p-4">
      <div className="flex items-center gap-3 mb-4">
        <Filter className="w-5 h-5 text-gray-600" />
        <h3 className="text-gray-900">Filters</h3>
        {hasActiveFilters && onClearAll && (
          <button
            onClick={onClearAll}
            className="ml-auto text-sm text-blue-600 hover:text-blue-700 flex items-center gap-1"
          >
            <X className="w-4 h-4" />
            Clear All
          </button>
        )}
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        {filters.map((filter) => (
          <div key={filter.key}>
            <label className="block text-sm text-gray-700 mb-1.5">
              {filter.label}
            </label>
            {filter.type === 'select' || filter.options ? (
              <select
                value={filter.value}
                onChange={(e) => filter.onChange(e.target.value)}
                className="w-full px-3 py-2 bg-gray-50 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-200 focus:border-blue-400"
              >
                <option value="">All</option>
                {filter.options?.map((option) => (
                  <option key={option.value} value={option.value}>
                    {option.label}
                  </option>
                ))}
              </select>
            ) : filter.type === 'date' ? (
              <input
                type="date"
                value={filter.value}
                onChange={(e) => filter.onChange(e.target.value)}
                className="w-full px-3 py-2 bg-gray-50 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-200 focus:border-blue-400"
              />
            ) : (
              <input
                type="text"
                value={filter.value}
                onChange={(e) => filter.onChange(e.target.value)}
                placeholder={`Filter by ${filter.label.toLowerCase()}`}
                className="w-full px-3 py-2 bg-gray-50 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-200 focus:border-blue-400"
              />
            )}
          </div>
        ))}
        {rightContent && (
          <div className="flex items-end">
            {rightContent}
          </div>
        )}
      </div>
    </div>
  );
}
