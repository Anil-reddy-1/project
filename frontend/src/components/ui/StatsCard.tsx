import { isValidElement } from 'react';
import type { ReactNode, ComponentType } from 'react';
import { StatTile } from './StatTile';

interface StatsCardProps {
  title: string;
  value: string | number;
  subtitle?: string;
  description?: string; // Legacy alias
  icon?: ComponentType<{ className?: string }> | ReactNode;
  iconColor?: string;
  /** Legacy; ignored (tiles no longer draw an icon background). */
  iconBg?: string;
  children?: ReactNode;
  trend?: 'up' | 'down' | 'neutral' | string;
  trendValue?: string;
}

function renderIconContent(
  icon: ComponentType<{ className?: string }> | ReactNode,
  iconColor: string
): ReactNode {
  if (!icon) return null;
  // Already a rendered element (e.g. <Users className="..." />)
  if (isValidElement(icon)) return icon;
  // Function component, or forwardRef/object-based component (e.g. Lucide icons)
  if (typeof icon === 'function' || (typeof icon === 'object' && icon !== null && '$$typeof' in icon)) {
    const Icon = icon as ComponentType<{ className?: string }>;
    return <Icon className={`w-4 h-4 ${iconColor}`} />;
  }
  return icon as ReactNode;
}

/** Legacy KPI card API, rendered with the shared StatTile. */
export function StatsCard({
  title,
  value,
  subtitle,
  description,
  icon,
  iconColor = 'text-forest',
  children,
  trend,
  trendValue,
}: StatsCardProps) {
  const tone = trend === 'up' ? 'up' : trend === 'down' ? 'down' : 'neutral';
  const delta = trend && trendValue && trend !== 'neutral' ? `${trend === 'up' ? '↑' : '↓'} ${trendValue}` : undefined;
  return (
    <StatTile
      label={title}
      value={String(value)}
      hint={subtitle || description}
      delta={delta}
      tone={tone}
      icon={icon ? renderIconContent(icon, iconColor) : undefined}
    >
      {children}
    </StatTile>
  );
}
