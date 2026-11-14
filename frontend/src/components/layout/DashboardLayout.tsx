import type { ReactNode } from 'react';
import { useAuth } from '../../context/AuthContext';
import { AdminShell } from './shells/AdminShell';
import { BuyerShell } from './shells/BuyerShell';
import { SupervisorShell } from './shells/SupervisorShell';
import { DeliveryShell } from './shells/DeliveryShell';

interface DashboardLayoutProps {
  children: ReactNode;
  title?: string;
  subtitle?: string;
}

/**
 * Chooses the shell by the signed-in user's role (unchanged behaviour): an admin
 * visiting buyer/supervisor/delivery routes keeps the admin shell.
 */
export function DashboardLayout({ children, title, subtitle }: DashboardLayoutProps) {
  const { user } = useAuth();

  switch (user?.role) {
    case 'buyer':
      return <BuyerShell>{children}</BuyerShell>;
    case 'supervisor':
      return <SupervisorShell title={title} subtitle={subtitle}>{children}</SupervisorShell>;
    case 'delivery':
      return <DeliveryShell title={title} subtitle={subtitle}>{children}</DeliveryShell>;
    default:
      return <AdminShell title={title} subtitle={subtitle}>{children}</AdminShell>;
  }
}
