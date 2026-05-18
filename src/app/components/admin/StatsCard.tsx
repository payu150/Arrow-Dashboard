import { LucideIcon } from 'lucide-react';
import { Card, CardContent } from '../ui/card';

interface StatsCardProps {
  label: string;
  value: string | number;
  icon: LucideIcon;
  color?: 'blue' | 'green' | 'red' | 'yellow' | 'purple' | 'orange' | 'gray';
  trend?: {
    value: string;
    direction: 'up' | 'down';
  };
  subtitle?: string;
}

const colorClasses = {
  blue: {
    icon: 'text-blue-600',
    bg: 'bg-blue-50',
    trend: 'text-blue-600',
  },
  green: {
    icon: 'text-green-600',
    bg: 'bg-green-50',
    trend: 'text-green-600',
  },
  red: {
    icon: 'text-red-600',
    bg: 'bg-red-50',
    trend: 'text-red-600',
  },
  yellow: {
    icon: 'text-yellow-600',
    bg: 'bg-yellow-50',
    trend: 'text-yellow-600',
  },
  purple: {
    icon: 'text-purple-600',
    bg: 'bg-purple-50',
    trend: 'text-purple-600',
  },
  orange: {
    icon: 'text-orange-600',
    bg: 'bg-orange-50',
    trend: 'text-orange-600',
  },
  gray: {
    icon: 'text-gray-600',
    bg: 'bg-gray-50',
    trend: 'text-gray-600',
  },
};

export function StatsCard({ 
  label, 
  value, 
  icon: Icon, 
  color = 'blue',
  trend,
  subtitle,
}: StatsCardProps) {
  const colors = colorClasses[color] || colorClasses.blue;

  return (
    <Card className="hover:shadow-md transition-shadow">
      <CardContent className="pt-6">
        <div className="flex items-start justify-between">
          <div className="flex-1">
            <p className="text-sm text-gray-600 mb-1">{label}</p>
            <p className="text-3xl text-gray-900 mb-1">{value}</p>
            {subtitle && (
              <p className="text-xs text-gray-500">{subtitle}</p>
            )}
            {trend && (
              <div className={`text-sm ${colors.trend} mt-2`}>
                {trend.direction === 'up' ? '↑' : '↓'} {trend.value}
              </div>
            )}
          </div>
          <div className={`${colors.bg} ${colors.icon} p-3 rounded-lg`}>
            <Icon className="w-6 h-6" />
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
