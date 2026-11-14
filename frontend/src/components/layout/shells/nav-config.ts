import type { LucideIcon } from 'lucide-react';
import {
  LayoutDashboard,
  Users,
  BadgeCheck,
  Package,
  DollarSign,
  Truck,
  Wallet,
  BarChart3,
  Heart,
  Home,
  ClipboardList,
  MapPin,
  User,
  Boxes,
  Navigation,
  Store,
  ShoppingBag,
} from 'lucide-react';

export type ShellRole = 'admin' | 'buyer' | 'supervisor' | 'delivery';

export interface NavItem {
  path: string;
  label: string;
  icon: LucideIcon;
  /** Extra path prefixes that also mark this item active (detail pages). */
  match?: string[];
}

export interface NavSection {
  title?: string;
  items: NavItem[];
}

/** Sidebar navigation (admin). Only existing routes. */
export const ADMIN_NAV: NavSection[] = [
  { items: [{ path: '/admin/dashboard', label: 'Dashboard', icon: LayoutDashboard }] },
  {
    title: 'Catalogue',
    items: [
      { path: '/admin/products', label: 'Products', icon: Package },
      { path: '/admin/pricing', label: 'Pricing & Margins', icon: DollarSign },
      { path: '/admin/stock', label: 'Stock', icon: Boxes },
    ],
  },
  {
    title: 'Operations',
    items: [
      { path: '/admin/orders', label: 'Orders', icon: ClipboardList, match: ['/admin/orders/'] },
      { path: '/admin/deliveries', label: 'Deliveries', icon: Truck },
      { path: '/admin/debts', label: 'Supplier debts', icon: Wallet },
    ],
  },
  {
    title: 'People',
    items: [
      { path: '/admin/staff', label: 'Staff', icon: BadgeCheck },
      { path: '/admin/users', label: 'Users', icon: Users },
    ],
  },
  { title: 'Insights', items: [{ path: '/admin/analytics', label: 'Analytics', icon: BarChart3 }] },
];

/** Top tabs on >=768px and bottom tabs on phones (supervisor). */
export const SUPERVISOR_TABS: NavItem[] = [
  { path: '/supervisor/dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { path: '/supervisor/orders', label: 'Orders', icon: ClipboardList, match: ['/supervisor/orders/'] },
  { path: '/supervisor/products', label: 'Products', icon: Package },
  { path: '/buyer/profile', label: 'Account', icon: User },
];

/** Bottom tabs (delivery partner). */
export const DELIVERY_TABS: NavItem[] = [
  { path: '/delivery/dashboard', label: 'Today', icon: Navigation },
  { path: '/delivery/deliveries', label: 'Deliveries', icon: Truck, match: ['/delivery/deliveries/'] },
  { path: '/buyer/profile', label: 'Account', icon: User },
];

/** Bottom tabs on phones (buyer). */
export const BUYER_TABS: NavItem[] = [
  { path: '/buyer/home', label: 'Shop', icon: Store },
  { path: '/buyer/products', label: 'Products', icon: ShoppingBag, match: ['/buyer/products/'] },
  { path: '/buyer/wishlist', label: 'Wishlist', icon: Heart },
  { path: '/buyer/orders', label: 'Orders', icon: ClipboardList, match: ['/buyer/orders/'] },
  { path: '/buyer/profile', label: 'Account', icon: User },
];

/** Desktop top-bar links (buyer). */
export const BUYER_LINKS: NavItem[] = [
  { path: '/buyer/home', label: 'Home', icon: Home },
  { path: '/buyer/products', label: 'Products', icon: Package, match: ['/buyer/products/'] },
  { path: '/buyer/orders', label: 'My orders', icon: ClipboardList, match: ['/buyer/orders/'] },
  { path: '/buyer/wishlist', label: 'Wishlist', icon: Heart },
];

/** Account-menu links (buyer). */
export const BUYER_ACCOUNT_LINKS: NavItem[] = [
  { path: '/buyer/profile', label: 'My profile', icon: User },
  { path: '/buyer/addresses', label: 'Addresses', icon: MapPin },
  { path: '/buyer/orders', label: 'My orders', icon: ClipboardList },
  { path: '/buyer/wishlist', label: 'Wishlist', icon: Heart },
];

export function isNavActive(pathname: string, item: NavItem): boolean {
  if (pathname === item.path) return true;
  return (item.match ?? []).some((prefix) => pathname.startsWith(prefix));
}
