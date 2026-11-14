import { useState, useEffect } from 'react';
import { DashboardLayout } from '../../components/layout';
import { LoadingSpinner } from '../../components/ui';
import { TrendChart } from '../../components/charts';
import {
  TrendingUp,
  TrendingDown,
  Package,
  Truck,
  DollarSign,
  ShoppingCart,
  AlertTriangle,
  ArrowUpRight,
  ArrowDownRight,
  BarChart3,
  PieChart,
  Activity,
} from 'lucide-react';
import { Link } from 'react-router-dom';
import { toast } from 'react-hot-toast';
import { 
  analyticsService, 
  dashboardService,
  type SalesAnalytics, 
  type StockAnalytics,
  type DeliveryAnalytics
} from '../../services';

// Import from dashboard service
import type { TrendDataPoint } from '../../services/dashboard.service';
import { usePageMeta } from '../../hooks/usePageMeta';

interface AnalyticsMetric {
  label: string;
  value: string | number;
  change: string;
  changeType: 'increase' | 'decrease' | 'neutral';
  icon: typeof TrendingUp;
  iconBg: string;
  iconColor: string;
}

interface TopProduct {
  name: string;
  sales: number;
  revenue: number;
  trend: number;
}

interface DeliveryMetric {
  partner: string;
  completed: number;
  pending: number;
  avgTime: string;
  rating: number;
}

interface AnalyticsData {
  sales: SalesAnalytics | null;
  stock: StockAnalytics | null;
  delivery: DeliveryAnalytics | null;
  dashboardStats: {
    revenue: { total: number; change: number; period: string };
    orders: { total: number; change: number; pending: number };
    lowStockItems: number;
    activeDeliveries: number;
    pendingDebts: number;
  } | null;
  trendData: TrendDataPoint[] | null;
}

export function Analytics() {
  usePageMeta({
    title: 'Analytics',
    description: 'Sales trends, top products and business reports.',
    noindex: true,
  });
  const [loading, setLoading] = useState(true);
  const [loadingTrend, setLoadingTrend] = useState(true);
  const [dateRange, setDateRange] = useState<'7d' | '30d' | '90d'>('30d');
  const [analyticsData, setAnalyticsData] = useState<AnalyticsData>({
    sales: null,
    stock: null,
    delivery: null,
    dashboardStats: null,
    trendData: null,
  });

  useEffect(() => {
    fetchAnalytics();
    fetchTrendData();
  }, [dateRange]);

  const getDateRange = () => {
    const endDate = new Date();
    const startDate = new Date();
    
    switch (dateRange) {
      case '7d':
        startDate.setDate(endDate.getDate() - 7);
        break;
      case '30d':
        startDate.setDate(endDate.getDate() - 30);
        break;
      case '90d':
        startDate.setDate(endDate.getDate() - 90);
        break;
    }
    
    return {
      startDate: startDate.toISOString().split('T')[0],
      endDate: endDate.toISOString().split('T')[0],
    };
  };

  const fetchTrendData = async () => {
    try {
      setLoadingTrend(true);
      const trendData = await dashboardService.getTrendData();
      setAnalyticsData(prev => ({ ...prev, trendData }));
    } catch (error: any) {
      console.error('Error fetching trend data:', error);
      // Don't show error toast, just log - we'll show empty state in UI
      setAnalyticsData(prev => ({ ...prev, trendData: [] }));
    } finally {
      setLoadingTrend(false);
    }
  };

  const fetchAnalytics = async () => {
    try {
      setLoading(true);
      const { startDate, endDate } = getDateRange();

      // Fetch all analytics in parallel
      const [salesData, stockData, deliveryData, dashStats] = await Promise.all([
        analyticsService.getSalesAnalytics(startDate, endDate).catch(err => {
          console.error('Sales analytics error:', err);
          return null;
        }),
        analyticsService.getStockAnalytics(startDate, endDate).catch(err => {
          console.error('Stock analytics error:', err);
          return null;
        }),
        analyticsService.getDeliveryAnalytics(startDate, endDate).catch(err => {
          console.error('Delivery analytics error:', err);
          return null;
        }),
        dashboardService.getStats().catch(err => {
          console.error('Dashboard stats error:', err);
          return null;
        }),
      ]);

      setAnalyticsData({
        sales: salesData,
        stock: stockData,
        delivery: deliveryData,
        dashboardStats: dashStats,
        trendData: null,
      });
    } catch (error: any) {
      console.error('Error fetching analytics:', error);
      toast.error(error?.message || 'Failed to load analytics data');
    } finally {
      setLoading(false);
    }
  };

  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat('en-IN', {
      style: 'currency',
      currency: 'INR',
      minimumFractionDigits: 0,
    }).format(amount);
  };

  // Compute metrics from real data
  const overviewMetrics: AnalyticsMetric[] = [
    {
      label: 'Total Revenue',
      value: formatCurrency(analyticsData.dashboardStats?.revenue.total || 0),
      change: `${(analyticsData.dashboardStats?.revenue?.change ?? 0) >= 0 ? '+' : ''}${analyticsData.dashboardStats?.revenue?.change ?? 0}%`,
      changeType: (analyticsData.dashboardStats?.revenue?.change ?? 0) >= 0 ? 'increase' : 'decrease',
      icon: DollarSign,
      iconBg: 'bg-[#E3F1EA]',
      iconColor: 'text-ok',
    },
    {
      label: 'Total Orders',
      value: analyticsData.dashboardStats?.orders.total.toLocaleString() || '0',
      change: `${(analyticsData.dashboardStats?.orders?.change ?? 0) >= 0 ? '+' : ''}${analyticsData.dashboardStats?.orders?.change ?? 0}%`,
      changeType: (analyticsData.dashboardStats?.orders?.change ?? 0) >= 0 ? 'increase' : 'decrease',
      icon: ShoppingCart,
      iconBg: 'bg-forest-tint',
      iconColor: 'text-forest',
    },
    {
      label: 'Active Deliveries',
      value: analyticsData.dashboardStats?.activeDeliveries || 0,
      change: '0%',
      changeType: 'neutral',
      icon: Truck,
      iconBg: 'bg-[#E3ECF3]',
      iconColor: 'text-info',
    },
    {
      label: 'Stock Value',
      value: formatCurrency(analyticsData.stock?.summary?.inventory_value || 0),
      change: '0%',
      changeType: 'neutral',
      icon: Package,
      iconBg: 'bg-forest-tint',
      iconColor: 'text-forest',
    },
  ];

  const topProducts: TopProduct[] = (analyticsData.sales?.topProducts || []).slice(0, 5).map(p => ({
    name: p.name,
    sales: parseInt(p.units_sold?.toString() || '0'),
    revenue: parseFloat(p.revenue?.toString() || '0'),
    trend: 0, // Can be calculated with previous period data
  }));

  const deliveryMetrics: DeliveryMetric[] = (analyticsData.delivery?.partnerPerformance || []).slice(0, 4).map(p => ({
    partner: p.partner_name,
    completed: p.successful_deliveries,
    pending: p.total_deliveries - p.successful_deliveries,
    avgTime: `${parseFloat(p.avg_delivery_hours?.toString() || '0').toFixed(1)} hrs`,
    rating: parseFloat(p.success_rate?.toString() || '0') / 20, // Convert percentage to 5-star rating
  }));

  const stockAlerts = (analyticsData.stock?.lowStockItems || []).slice(0, 4).map(item => ({
    product: item.name,
    category: 'General',
    stock: item.quantity,
    status: item.quantity === 0 ? 'out' : item.quantity <= (item.min_stock * 0.3) ? 'critical' : 'low',
  }));

  // Calculate sales by category
  const topCategories = analyticsData.sales?.topCategories || [];
  const totalCategoryRevenue = topCategories.reduce((sum, cat) => sum + parseFloat(cat.revenue?.toString() || '0'), 0);
  const salesByCategory = topCategories.slice(0, 6).map(cat => {
    const revenue = parseFloat(cat.revenue?.toString() || '0');
    return {
      category: cat.category,
      percentage: totalCategoryRevenue > 0 ? Math.round((revenue / totalCategoryRevenue) * 100) : 0,
      amount: revenue,
    };
  });

  if (loading) {
    return (
      <DashboardLayout title="Analytics" subtitle="Business insights and performance metrics">
        <div className="flex items-center justify-center h-96">
          <LoadingSpinner size="lg" text="Loading analytics…" />
        </div>
      </DashboardLayout>
    );
  }

  return (
    <DashboardLayout title="Analytics" subtitle="Business insights and performance metrics">
      <div className="flex flex-col gap-6">
        {/* Header with Date Range Selector */}
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-[22px] font-bold text-ink">Business Analytics</h1>
            <p className="text-sm text-ink-2 mt-0.5">
              Comprehensive overview of sales, deliveries, and stock performance
            </p>
          </div>
          <div className="flex items-center gap-2">
            <div className="flex bg-surface border border-line rounded-lg p-1 shadow-sm">
              {(['7d', '30d', '90d'] as const).map((range) => (
                <button
                  key={range}
                  onClick={() => setDateRange(range)}
                  className={`px-4 py-1.5 text-sm font-medium rounded-md transition-all ${
                    dateRange === range
                      ? 'bg-forest text-white shadow-sm'
                      : 'text-ink-2 hover:text-ink'
                  }`}
                >
                  {range === '7d' && 'Last 7 Days'}
                  {range === '30d' && 'Last 30 Days'}
                  {range === '90d' && 'Last 90 Days'}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Overview Metrics */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          {overviewMetrics.map((metric, i) => {
            const Icon = metric.icon;
            const ChangeIcon = metric.changeType === 'increase' ? ArrowUpRight : ArrowDownRight;
            return (
              <div
                key={i}
                className="bg-surface rounded-card border border-line shadow-sm p-5 hover:shadow-md transition-shadow"
              >
                <div className="flex items-center justify-between mb-3">
                  <div className={`w-12 h-12 rounded-card ${metric.iconBg} flex items-center justify-center`}>
                    <Icon className={`w-6 h-6 ${metric.iconColor}`} />
                  </div>
                  <div
                    className={`flex items-center gap-1 px-2 py-1 rounded-full text-xs font-semibold ${
                      metric.changeType === 'increase'
                        ? 'bg-[#E3F1EA] text-ok'
                        : metric.changeType === 'decrease'
                        ? 'bg-[#F6E1DC] text-bad'
                        : 'bg-paper text-ink-2'
                    }`}
                  >
                    <ChangeIcon className="w-3 h-3" />
                    {metric.change}
                  </div>
                </div>
                <p className="text-sm text-ink-2 mb-1">{metric.label}</p>
                <p className="text-2xl font-bold text-ink">{metric.value}</p>
              </div>
            );
          })}
        </div>

        {/* 5-Day Performance Trend */}
        <div className="bg-surface rounded-card border border-line shadow-sm overflow-hidden">
          <div className="flex items-center justify-between px-6 py-4 border-b border-line bg-forest-tint/50">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-card bg-forest-tint flex items-center justify-center">
                <Activity className="w-5 h-5 text-forest" />
              </div>
              <div>
                <h3 className="text-base font-semibold text-ink">5-Day Performance Trend</h3>
                <p className="text-xs text-ink-2">Orders and successful deliveries over the past 5 days</p>
              </div>
            </div>
          </div>

          <div className="p-6">
            {loadingTrend ? (
              <div className="flex items-center justify-center h-[300px]">
                <LoadingSpinner size="md" text="Loading trend data…" />
              </div>
            ) : analyticsData.trendData && analyticsData.trendData.length > 0 ? (
              <TrendChart
                data={analyticsData.trendData}
                dataKeyLeft="orders"
                dataKeyRight="successful_deliveries"
                leftLabel="Orders"
                rightLabel="Successful Deliveries"
                leftColor="#1F3D36"
                rightColor="#2F7D5B"
                height={300}
              />
            ) : (
              <div className="flex flex-col items-center justify-center h-[300px] text-center">
                <BarChart3 className="w-16 h-16 text-ink-3 mb-3" />
                <p className="text-sm font-medium text-ink-2">No trend data available</p>
                <p className="text-xs text-ink-3 mt-1">Data will appear once orders and deliveries are recorded</p>
              </div>
            )}
          </div>
        </div>

        {/* Main Analytics Sections */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Sales Analytics */}
          <div className="lg:col-span-2 space-y-6">
            {/* Top Products */}
            <div className="bg-surface rounded-card border border-line shadow-sm overflow-hidden">
              <div className="flex items-center justify-between px-6 py-4 border-b border-line bg-[#E3F1EA]/50">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-card bg-[#E3F1EA] flex items-center justify-center">
                    <BarChart3 className="w-5 h-5 text-ok" />
                  </div>
                  <div>
                    <h3 className="text-base font-semibold text-ink">Sales Performance</h3>
                    <p className="text-xs text-ink-2">Top selling products</p>
                  </div>
                </div>
                <Link
                  to="/admin/sales"
                  className="text-sm font-medium text-forest hover:text-forest-2 flex items-center gap-1"
                >
                  View All
                  <ArrowUpRight className="w-4 h-4" />
                </Link>
              </div>

              <div className="p-6">
                <div className="space-y-4">
                  {topProducts.map((product, i) => (
                    <div
                      key={i}
                      className="flex items-center justify-between p-4 bg-paper rounded-card hover:bg-sunk transition-colors"
                    >
                      <div className="flex items-center gap-4 flex-1">
                        <div className="w-8 h-8 rounded-lg bg-surface flex items-center justify-center font-bold text-ink-2 text-sm">
                          #{i + 1}
                        </div>
                        <div className="flex-1">
                          <p className="font-semibold text-ink text-sm">{product.name}</p>
                          <p className="text-xs text-ink-2 mt-0.5">{product.sales} units sold</p>
                        </div>
                      </div>
                      <div className="text-right">
                        <p className="font-bold text-ink">{formatCurrency(product.revenue)}</p>
                        <p
                          className={`text-xs font-semibold flex items-center gap-1 justify-end ${
                            product.trend >= 0 ? 'text-ok' : 'text-bad'
                          }`}
                        >
                          {product.trend >= 0 ? (
                            <TrendingUp className="w-3 h-3" />
                          ) : (
                            <TrendingDown className="w-3 h-3" />
                          )}
                          {Math.abs(product.trend)}%
                        </p>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            {/* Sales by Category */}
            <div className="bg-surface rounded-card border border-line shadow-sm overflow-hidden">
              <div className="flex items-center justify-between px-6 py-4 border-b border-line bg-forest-tint/50">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-card bg-forest-tint flex items-center justify-center">
                    <PieChart className="w-5 h-5 text-forest" />
                  </div>
                  <div>
                    <h3 className="text-base font-semibold text-ink">Sales by Category</h3>
                    <p className="text-xs text-ink-2">Revenue distribution</p>
                  </div>
                </div>
              </div>

              <div className="p-6">
                <div className="space-y-3">
                  {salesByCategory.map((item, i) => (
                    <div key={i}>
                      <div className="flex items-center justify-between mb-2">
                        <span className="text-sm font-medium text-ink">{item.category}</span>
                        <div className="text-right">
                          <span className="text-sm font-bold text-ink">{formatCurrency(item.amount)}</span>
                          <span className="text-xs text-ink-2 ml-2">({item.percentage}%)</span>
                        </div>
                      </div>
                      <div className="w-full h-2 bg-sunk rounded-full overflow-hidden">
                        <div
                          className="h-full bg-forest rounded-full transition-all"
                          style={{ width: `${item.percentage}%` }}
                        />
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>

          {/* Right Column - Deliveries & Stock */}
          <div className="space-y-6">
            {/* Delivery Performance */}
            <div className="bg-surface rounded-card border border-line shadow-sm overflow-hidden">
              <div className="flex items-center justify-between px-6 py-4 border-b border-line bg-[#E3ECF3]/50">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-card bg-[#E3ECF3] flex items-center justify-center">
                    <Truck className="w-5 h-5 text-info" />
                  </div>
                  <div>
                    <h3 className="text-base font-semibold text-ink">Deliveries</h3>
                    <p className="text-xs text-ink-2">Partner performance</p>
                  </div>
                </div>
                <Link
                  to="/admin/deliveries"
                  className="text-sm font-medium text-forest hover:text-forest-2 flex items-center gap-1"
                >
                  Details
                  <ArrowUpRight className="w-4 h-4" />
                </Link>
              </div>

              <div className="p-6">
                <div className="space-y-4">
                  {deliveryMetrics.map((partner, i) => (
                    <div key={i} className="p-4 bg-paper rounded-card">
                      <div className="flex items-center justify-between mb-3">
                        <p className="font-semibold text-ink text-sm">{partner.partner}</p>
                        <div className="flex items-center gap-1">
                          <Activity className="w-4 h-4 text-low" />
                          <span className="text-sm font-bold text-ink">{partner.rating}</span>
                        </div>
                      </div>
                      <div className="grid grid-cols-3 gap-2 text-xs">
                        <div>
                          <p className="text-ink-2">Completed</p>
                          <p className="font-bold text-ok">{partner.completed}</p>
                        </div>
                        <div>
                          <p className="text-ink-2">Pending</p>
                          <p className="font-bold text-low">{partner.pending}</p>
                        </div>
                        <div>
                          <p className="text-ink-2">Avg Time</p>
                          <p className="font-bold text-ink">{partner.avgTime}</p>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            {/* Stock Alerts */}
            <div className="bg-surface rounded-card border border-line shadow-sm overflow-hidden">
              <div className="flex items-center justify-between px-6 py-4 border-b border-line bg-[#FBEFD5]/50">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-card bg-[#FBEFD5] flex items-center justify-center">
                    <AlertTriangle className="w-5 h-5 text-low" />
                  </div>
                  <div>
                    <h3 className="text-base font-semibold text-ink">Stock Alerts</h3>
                    <p className="text-xs text-ink-2">Low inventory items</p>
                  </div>
                </div>
                <Link
                  to="/admin/stock"
                  className="text-sm font-medium text-forest hover:text-forest-2 flex items-center gap-1"
                >
                  Manage
                  <ArrowUpRight className="w-4 h-4" />
                </Link>
              </div>

              <div className="p-6">
                <div className="space-y-3">
                  {stockAlerts.map((alert, i) => (
                    <div
                      key={i}
                      className={`p-3 rounded-card border-2 ${
                        alert.status === 'critical'
                          ? 'bg-[#F6E1DC] border-bad/30'
                          : alert.status === 'out'
                          ? 'bg-[#F6E1DC] border-bad/30'
                          : 'bg-[#FBEFD5] border-low/30'
                      }`}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="flex-1 min-w-0">
                          <p className="font-semibold text-ink text-sm truncate">{alert.product}</p>
                          <p className="text-xs text-ink-2 mt-0.5">{alert.category}</p>
                        </div>
                        <div className="text-right shrink-0">
                          <p
                            className={`text-sm font-bold ${
                              alert.status === 'out' ? 'text-bad' : 'text-low'
                            }`}
                          >
                            {alert.stock} units
                          </p>
                          <p className="text-[10px] font-semibold text-ink-2 uppercase">
                            {alert.status === 'out' ? 'Out of Stock' : alert.status}
                          </p>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Quick Action Cards */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <Link
            to="/admin/orders"
            className="bg-forest-tint rounded-card p-6 border-2 border-forest/30 hover:shadow-lg transition-all group"
          >
            <div className="flex items-center justify-between mb-3">
              <div className="w-12 h-12 rounded-card bg-forest flex items-center justify-center">
                <ShoppingCart className="w-6 h-6 text-white" />
              </div>
              <ArrowUpRight className="w-5 h-5 text-forest group-hover:translate-x-1 group-hover:-translate-y-1 transition-transform" />
            </div>
            <h3 className="text-lg font-bold text-ink mb-1">Manage Orders</h3>
            <p className="text-sm text-ink-2">View and process customer orders</p>
          </Link>

          <Link
            to="/admin/deliveries"
            className="bg-[#E3ECF3] rounded-card p-6 border-2 border-info/30 hover:shadow-lg transition-all group"
          >
            <div className="flex items-center justify-between mb-3">
              <div className="w-12 h-12 rounded-card bg-info flex items-center justify-center">
                <Truck className="w-6 h-6 text-white" />
              </div>
              <ArrowUpRight className="w-5 h-5 text-info group-hover:translate-x-1 group-hover:-translate-y-1 transition-transform" />
            </div>
            <h3 className="text-lg font-bold text-ink mb-1">Track Deliveries</h3>
            <p className="text-sm text-ink-2">Monitor delivery status and partners</p>
          </Link>

          <Link
            to="/admin/stock"
            className="bg-forest-tint rounded-card p-6 border-2 border-forest/30 hover:shadow-lg transition-all group"
          >
            <div className="flex items-center justify-between mb-3">
              <div className="w-12 h-12 rounded-card bg-forest flex items-center justify-center">
                <Package className="w-6 h-6 text-white" />
              </div>
              <ArrowUpRight className="w-5 h-5 text-forest group-hover:translate-x-1 group-hover:-translate-y-1 transition-transform" />
            </div>
            <h3 className="text-lg font-bold text-ink mb-1">Update Stock</h3>
            <p className="text-sm text-ink-2">Manage inventory and restocking</p>
          </Link>
        </div>
      </div>
    </DashboardLayout>
  );
}
