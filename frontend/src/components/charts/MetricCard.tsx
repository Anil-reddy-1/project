import React from 'react';
import { TrendingUp, TrendingDown, Minus, type LucideIcon } from 'lucide-react';

export interface MetricCardProps {
  title: string;
  value: string | number;
  icon?: LucideIcon;
  trend?: {
    value: number;
    label?: string;
  };
  subtitle?: string;
  color?: 'blue' | 'green' | 'amber' | 'red' | 'purple' | 'gray';
  format?: 'number' | 'currency' | 'percentage';
}

const colorStyles = {
  blue: 'bg-forest-tint text-forest border-forest/30',
  green: 'bg-[#E3F1EA] text-ok border-ok/30',
  amber: 'bg-[#FBEFD5] text-low border-low/30',
  red: 'bg-[#F6E1DC] text-bad border-bad/30',
  purple: 'bg-[#E3ECF3] text-info border-info/30',
  gray: 'bg-paper text-ink-2 border-line',
};

const formatValue = (value: string | number, format?: 'number' | 'currency' | 'percentage'): string => {
  if (typeof value === 'string') return value;
  
  switch (format) {
    case 'currency':
      return new Intl.NumberFormat('en-US', {
        style: 'currency',
        currency: 'USD',
        minimumFractionDigits: 0,
        maximumFractionDigits: 0,
      }).format(value);
    case 'percentage':
      return `${value.toFixed(1)}%`;
    case 'number':
    default:
      return new Intl.NumberFormat('en-US').format(value);
  }
};

export const MetricCard: React.FC<MetricCardProps> = ({
  title,
  value,
  icon: Icon,
  trend,
  subtitle,
  color = 'blue',
  format,
}) => {
  const getTrendIcon = () => {
    if (!trend) return null;
    
    if (trend.value > 0) return <TrendingUp className="w-4 h-4 text-ok" />;
    if (trend.value < 0) return <TrendingDown className="w-4 h-4 text-bad" />;
    return <Minus className="w-4 h-4 text-ink-3" />;
  };

  const getTrendColor = () => {
    if (!trend) return '';
    if (trend.value > 0) return 'text-ok';
    if (trend.value < 0) return 'text-bad';
    return 'text-ink-3';
  };

  return (
    <div className="bg-surface border border-line rounded-lg p-6 shadow-sm hover:shadow-md transition-shadow">
      <div className="flex items-center justify-between mb-4">
        <h3 className="text-sm font-medium text-ink-2">{title}</h3>
        {Icon && (
          <div className={`p-2 rounded-lg border ${colorStyles[color]}`}>
            <Icon className="w-5 h-5" />
          </div>
        )}
      </div>
      
      <div className="space-y-2">
        <p className="text-3xl font-bold text-ink">
          {formatValue(value, format)}
        </p>
        
        {(trend || subtitle) && (
          <div className="flex items-center gap-2 text-sm">
            {trend && (
              <div className={`flex items-center gap-1 font-medium ${getTrendColor()}`}>
                {getTrendIcon()}
                <span>
                  {Math.abs(trend.value)}%
                </span>
                {trend.label && (
                  <span className="text-ink-2 font-normal">{trend.label}</span>
                )}
              </div>
            )}
            
            {!trend && subtitle && (
              <span className="text-ink-2">{subtitle}</span>
            )}
          </div>
        )}
      </div>
    </div>
  );
};
