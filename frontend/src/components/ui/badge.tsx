import * as React from "react"
import { cva, type VariantProps } from "class-variance-authority"
import { cn } from "../../lib/utils"

const badgeVariants = cva(
  "inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-medium transition-colors focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2",
  {
    variants: {
      variant: {
        default:
          "border-transparent bg-forest text-white",
        secondary:
          "border-transparent bg-sunk text-ink-2",
        success:
          "border-transparent bg-[#E3F1EA] text-[#1B5A3F]",
        warning:
          "border-transparent bg-[#FBEFD5] text-[#7A4E0C]",
        danger:
          "border-transparent bg-[#F6E1DC] text-[#8F2F22]",
        outline: "text-foreground border-border",
      },
    },
    defaultVariants: {
      variant: "default",
    },
  }
)

export interface BadgeProps
  extends React.HTMLAttributes<HTMLDivElement>,
    VariantProps<typeof badgeVariants> {}

function Badge({ className, variant, ...props }: BadgeProps) {
  return (
    <div className={cn(badgeVariants({ variant }), className)} {...props} />
  )
}

// Status Badge with Indicator Dot
interface StatusBadgeProps extends BadgeProps {
  status: 'active' | 'inactive' | 'pending' | 'completed' | 'failed' | 'low-stock' | 'out-of-stock'
}

function StatusBadge({ status, className, ...props }: StatusBadgeProps) {
  const statusConfig = {
    active: { variant: 'success' as const, label: 'Active', dotColor: 'bg-ok' },
    inactive: { variant: 'secondary' as const, label: 'Inactive', dotColor: 'bg-ink-3' },
    pending: { variant: 'warning' as const, label: 'Pending', dotColor: 'bg-low' },
    completed: { variant: 'success' as const, label: 'Completed', dotColor: 'bg-ok' },
    failed: { variant: 'danger' as const, label: 'Failed', dotColor: 'bg-bad' },
    'low-stock': { variant: 'warning' as const, label: 'Low Stock', dotColor: 'bg-low' },
    'out-of-stock': { variant: 'danger' as const, label: 'Out of Stock', dotColor: 'bg-bad' },
  }

  const config = statusConfig[status]

  return (
    <Badge variant={config.variant} className={className} {...props}>
      <span className={cn("h-1.5 w-1.5 rounded-full", config.dotColor)} />
      {config.label}
    </Badge>
  )
}

export { Badge, StatusBadge, badgeVariants }
