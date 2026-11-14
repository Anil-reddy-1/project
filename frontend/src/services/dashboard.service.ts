import { api } from './api.service';

export interface CriticalProduct {
  id: string;
  name: string;
  sku: string;
  quantity: number;
  min_stock: number;
  unit: string;
  location: string;
  category: string;
  stock_percentage: number;
}

export interface DashboardStats {
  revenue: {
    total: number;
    change: number;
    period: string;
  };
  orders: {
    total: number;
    change: number;
    pending: number;
  };
  lowStockItems: number;
  outOfStockItems: number;
  activeDeliveries: number;
  pendingDebts: number;
  criticalProducts: CriticalProduct[];
  insights?: {
    ordersToday: number;
    activeCustomers: number;
    avgOrderValue: number;
    completedDeliveries: number;
  };
}

export interface TrendDataPoint {
  date: string;
  orders: number;
  revenue: number;
  successful_deliveries: number;
}

export interface DashboardStatsResponse {
  success: boolean;
  message: string;
  data: DashboardStats;
}

export interface TrendDataResponse {
  success: boolean;
  message: string;
  data: TrendDataPoint[];
}

export const dashboardService = {
  /**
   * Get dashboard statistics
   */
  getStats: () => api.get<DashboardStatsResponse>('/dashboard/stats').then(res => res.data),

  /**
   * Get 5-day trend data
   */
  getTrendData: () => api.get<TrendDataResponse>('/dashboard/trend').then(res => res.data),
};
