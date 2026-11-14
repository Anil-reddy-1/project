import { useState, useEffect } from 'react';
import { DashboardLayout } from '../../components/layout';
import { LoadingSpinner, StatusBadge } from '../../components/ui';
import {
  Package,
  TrendingUp,
  TrendingDown,
  AlertTriangle,
  CheckCircle,
  Clock,
  DollarSign,
  ShoppingCart,
  ArrowRight,
  X,
  Zap,
} from 'lucide-react';
import { dashboardService } from '../../services';
import type { DashboardStats } from '../../services';
import toast from 'react-hot-toast';
import { Link } from 'react-router-dom';
import { usePageMeta } from '../../hooks/usePageMeta';

export function Dashboard() {
  usePageMeta({
    title: 'Dashboard',
    description: 'Sales, open orders, low-stock alerts and receivables at a glance.',
    noindex: true,
  });
  const [_stats, setStats] = useState<DashboardStats | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [alertVisible, setAlertVisible] = useState(true);

  useEffect(() => {
    fetchDashboardStats();
  }, []);

  const fetchDashboardStats = async () => {
    try {
      setLoading(true);
      setError(null);
      const response = await dashboardService.getStats();
      setStats(response);
    } catch (error: any) {
      console.error('Error fetching dashboard stats:', error);
      const errorMsg = error.message || 'Failed to load dashboard data';
      setError(errorMsg);
      toast.error(errorMsg);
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

  if (loading) {
    return (
      <DashboardLayout title="OPS HUB" subtitle="Dashboard">
        <div className="flex items-center justify-center h-96">
          <LoadingSpinner size="lg" text="Loading dashboard…" />
        </div>
      </DashboardLayout>
    );
  }

  if (error && !_stats) {
    return (
      <DashboardLayout title="OPS HUB" subtitle="Dashboard">
        <div className="flex flex-col items-center justify-center h-96 gap-4">
          <div className="w-16 h-16 rounded-full bg-[#F6E1DC] flex items-center justify-center">
            <AlertTriangle className="w-8 h-8 text-bad" />
          </div>
          <div className="text-center">
            <h3 className="text-lg font-semibold text-ink mb-1">Failed to Load Dashboard</h3>
            <p className="text-sm text-ink-2">{error}</p>
          </div>
          <button
            onClick={fetchDashboardStats}
            className="px-4 py-2 bg-forest hover:bg-forest-2 text-white text-sm font-semibold rounded-lg transition-colors flex items-center gap-2"
          >
            <Clock className="w-4 h-4" />
            Retry
          </button>
        </div>
      </DashboardLayout>
    );
  }

  // Use real critical products from API
  const products = (_stats?.criticalProducts || []).map((product) => {
    const pct = product.stock_percentage || 0;
    const qty = product.quantity;
    
    let status: string;
    let statusVariant: 'danger' | 'warning' | 'success';
    
    if (qty === 0) {
      status = 'Out Of Stock';
      statusVariant = 'danger';
    } else if (pct < 25) {
      status = 'Critical';
      statusVariant = 'danger';
    } else {
      status = 'Low Stock';
      statusVariant = 'warning';
    }
    
    return {
      name: product.name,
      sku: product.sku,
      category: product.category || 'General',
      qty: qty,
      trigger: product.min_stock,
      location: product.location || 'N/A',
      status,
      statusVariant,
      pct,
    };
  });

  const criticalCount = products.filter(p => p.qty === 0 || p.pct < 25).length;

  const topMetrics: any[] = [
    {
      label: "Today's Revenue",
      value: _stats ? formatCurrency(_stats.revenue.total) : '₹0',
      icon: DollarSign,
      iconBg: 'bg-[#E3F1EA]',
      iconColor: 'text-ok',
      trend: _stats?.revenue.change ? `${_stats.revenue.change > 0 ? '+' : ''}${_stats.revenue.change}%` : undefined,
      trendUp: _stats ? _stats.revenue.change >= 0 : true,
    },
    {
      label: 'Orders',
      value: _stats ? _stats.orders.total.toString() : '0',
      icon: ShoppingCart,
      iconBg: 'bg-forest-tint',
      iconColor: 'text-forest',
      trend: _stats?.orders.change ? `${_stats.orders.change > 0 ? '+' : ''}${_stats.orders.change}%` : undefined,
      trendUp: _stats ? _stats.orders.change >= 0 : true,
    },
    {
      label: 'Low Stock',
      value: _stats ? _stats.lowStockItems.toString() : '0',
      icon: AlertTriangle,
      iconBg: 'bg-[#F6E1DC]',
      iconColor: 'text-bad',
      highlight: _stats ? _stats.lowStockItems > 0 : false,
    },
    {
      label: 'Out of Stock',
      value: _stats ? _stats.outOfStockItems.toString() : '0',
      icon: Package,
      iconBg: 'bg-[#FBEFD5]',
      iconColor: 'text-low',
      highlight: _stats ? _stats.outOfStockItems > 0 : false,
    },
    {
      label: 'Deliveries',
      value: _stats ? _stats.activeDeliveries.toString() : '0',
      icon: Package,
      iconBg: 'bg-[#E3ECF3]',
      iconColor: 'text-info',
    },
    {
      label: 'Pending Debts',
      value: _stats ? formatCurrency(_stats.pendingDebts) : '₹0',
      icon: TrendingDown,
      iconBg: 'bg-[#FBEFD5]',
      iconColor: 'text-low',
      highlight: _stats ? _stats.pendingDebts > 0 : false,
    }
  ];

  return (
    <DashboardLayout title="OPS HUB" subtitle="Dashboard">
      <div className="flex flex-col gap-6">
        {/* Alert Banner */}
        {alertVisible && criticalCount > 0 && (
          <div className="flex flex-col sm:flex-row items-start gap-3 bg-[#F6E1DC] border border-bad/30 rounded-card px-4 py-3.5">
            <div className="w-8 h-8 rounded-lg bg-[#F6E1DC] flex items-center justify-center shrink-0 mt-0.5">
              <AlertTriangle className="w-4 h-4 text-bad" />
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-sm font-semibold text-[#8F2F22]">Store Critical Restock Alert</p>
              <p className="text-sm text-bad mt-0.5">
                {criticalCount} products are critically low or out of stock.{' '}
                <Link to="/admin/stock" className="font-semibold underline underline-offset-2">
                  Prioritize Action →
                </Link>
              </p>
            </div>
            <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2 shrink-0 w-full sm:w-auto">
              <Link
                to="/admin/stock"
                className="px-3 py-1.5 bg-bad hover:bg-bad text-white text-xs font-semibold rounded-lg transition-colors text-center"
              >
                Review Now
              </Link>
              <button
                onClick={() => setAlertVisible(false)}
                className="p-1 text-bad hover:text-bad rounded-lg hover:bg-[#F6E1DC] transition-colors self-center sm:self-auto"
                type="button"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>
        )}

        {/* Page Header */}
        <section className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="min-w-0">
            <h1 className="text-xl sm:text-[22px] font-bold text-ink">Store Operations & Floor Execution</h1>
            <p className="text-sm text-ink-3 mt-0.5 flex items-center gap-2">
              <span className="w-1.5 h-1.5 rounded-full bg-ok inline-block"></span>
              FLOOR_ACTION: Active
              <span className="text-ink-3">·</span>
              <span>Last sync: 12:43 PM</span>
            </p>
          </div>
          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5">
            <button className="h-10 sm:h-9 px-4 bg-surface border border-line hover:bg-paper text-ink text-sm font-medium rounded-lg flex items-center justify-center gap-2 transition-all shadow-sm">
              <Package className="w-4 h-4 text-ink-2" />
              Add Product
            </button>
            <button className="h-10 sm:h-9 px-4 bg-forest hover:bg-forest-2 text-white text-sm font-semibold rounded-lg flex items-center justify-center gap-2 transition-all shadow-sm shadow-blue-200">
              <CheckCircle className="w-4 h-4" />
              Mark Payment
            </button>
          </div>
        </section>

        {/* Top Metrics Grid */}
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3.5">
          {topMetrics.map((metric, i) => {
            const Icon = metric.icon;
            return (
              <div
                key={i}
                className={`bg-surface rounded-card border p-3 hover:shadow-md hover:-translate-y-0.5 transition-all duration-200 sm:p-3.5 ${
                  metric.highlight
                    ? 'border-low/30 shadow-amber-50/80 shadow-sm'
                    : 'border-line shadow-sm'
                }`}
              >
                <div className="flex items-center justify-between mb-2">
                  <span className="text-[10px] uppercase font-semibold tracking-wider text-ink-3 line-clamp-1">
                    {metric.label}
                  </span>
                  <div className={`w-6 h-6 rounded-lg ${metric.iconBg} flex items-center justify-center`}>
                    <Icon className={`w-3 h-3 ${metric.iconColor}`} />
                  </div>
                </div>
                <div className="flex items-baseline gap-1.5 mb-0.5">
                  <span className={`text-[22px] font-bold tabular-nums ${metric.highlight ? 'text-low' : 'text-ink'}`}>
                    {metric.value}
                  </span>
                  {metric.trend && (
                    <span className={`text-[11px] font-semibold flex items-center gap-0.5 ${metric.trendUp ? 'text-ok' : 'text-bad'}`}>
                      {metric.trendUp ? <TrendingUp className="w-3 h-3" /> : <TrendingDown className="w-3 h-3" />}
                      {metric.trend}
                    </span>
                  )}
                </div>
                <p className="text-[11px] text-ink-3">{metric.sub}</p>
                {metric.badge && (
                  <span className={`mt-2 inline-block px-1.5 py-0.5 text-[10px] font-semibold rounded-full border ${metric.badgeColor}`}>
                    {metric.badge}
                  </span>
                )}
              </div>
            );
          })}
        </div>

        {/* Main Content */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
          {/* Left — Product Inventory Table */}
          <div className="lg:col-span-2 bg-surface rounded-card border border-line shadow-sm overflow-hidden">
            {/* Card Header */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 px-4 sm:px-5 py-4 border-b border-line">
              <div>
                <h2 className="text-[15px] font-semibold text-ink">
                  Critical Retail Status / Inventory
                </h2>
                <p className="text-xs text-ink-3 mt-0.5">Live floor stock levels</p>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <button className="text-xs text-forest hover:text-forest-2 font-medium px-2 py-1 hover:bg-forest-tint rounded-lg transition-colors">
                  Export
                </button>
                <button className="text-xs text-ink-2 hover:text-ink font-medium px-2 py-1 hover:bg-paper rounded-lg transition-colors">
                  Configure Alerts
                </button>
              </div>
            </div>

            {/* Table Header */}
            <div className="overflow-x-auto">
            <div className="hidden md:grid grid-cols-[2fr_1fr_1.2fr_1fr_auto_auto] gap-3 px-5 py-3 bg-paper border-b border-line">
              {['Product & SKU', 'Category', 'Qty / Trigger', 'Location', 'Status', ''].map((h, i) => (
                <div key={i} className="text-[10.5px] font-semibold text-ink-3 uppercase tracking-wider">
                  {h}
                </div>
              ))}
            </div>
            </div>

            {/* Product Rows */}
            <div className="overflow-x-auto">
            <div className="divide-y divide-line">
              {loading ? (
                // Skeleton loader
                [...Array(4)].map((_, i) => (
                  <div
                    key={i}
                    className="grid grid-cols-1 md:grid-cols-[2fr_1fr_1.2fr_1fr_auto_auto] gap-2 md:gap-3 px-5 py-3.5 items-center animate-pulse"
                  >
                    <div>
                      <div className="h-4 bg-line rounded w-3/4 mb-2"></div>
                      <div className="h-3 bg-sunk rounded w-1/2"></div>
                    </div>
                    <div>
                      <div className="h-6 bg-line rounded-full w-20"></div>
                    </div>
                    <div>
                      <div className="h-4 bg-line rounded w-16 mb-2"></div>
                      <div className="h-1 bg-sunk rounded w-full"></div>
                    </div>
                    <div>
                      <div className="h-3 bg-line rounded w-24"></div>
                    </div>
                    <div className="h-6 bg-line rounded-full w-16"></div>
                    <div className="h-8 bg-line rounded w-20"></div>
                  </div>
                ))
              ) : products.length === 0 ? (
                <div className="px-5 py-8 text-center">
                  <CheckCircle className="w-12 h-12 text-ok mx-auto mb-3" />
                  <p className="text-sm font-medium text-ink">All products are adequately stocked</p>
                  <p className="text-xs text-ink-3 mt-1">No critical inventory alerts at this time</p>
                </div>
              ) : (
                products.map((product, i) => {
                  const pct = product.pct;
                  return (
                    <div
                      key={i}
                      className="grid grid-cols-1 md:grid-cols-[2fr_1fr_1.2fr_1fr_auto_auto] gap-2 md:gap-3 px-5 py-3.5 items-center hover:bg-paper/70 transition-colors"
                    >
                      <div>
                        <p className="text-sm font-semibold text-ink truncate">{product.name}</p>
                        <p className="text-xs text-ink-3 font-mono mt-0.5">{product.sku}</p>
                      </div>
                      <div>
                        <span className="text-xs text-ink-2 bg-sunk px-2 py-0.5 rounded-full font-medium">
                          {product.category}
                        </span>
                      </div>
                      <div>
                        <p className={`text-sm font-mono font-bold tabular-nums ${
                          product.qty === 0 ? 'text-bad' : product.qty < 10 ? 'text-low' : 'text-ink'
                        }`}>
                          {product.qty} / {product.trigger}
                        </p>
                        {/* Mini stock bar */}
                        <div className="w-full h-1 bg-sunk rounded-full mt-1.5 overflow-hidden">
                          <div
                            className={`h-full rounded-full transition-all ${
                              pct === 0 ? 'bg-bad' : pct < 25 ? 'bg-low' : 'bg-ok'
                            }`}
                            style={{ width: `${Math.min(pct, 100)}%` }}
                          />
                        </div>
                      </div>
                      <div>
                        <p className="text-xs text-ink-2 leading-tight">{product.location}</p>
                      </div>
                      <StatusBadge status={product.status} variant={product.statusVariant} dot size="sm" />
                      <button className="px-2.5 py-1 bg-forest hover:bg-forest-2 text-white text-xs font-semibold rounded-lg transition-colors shrink-0 shadow-sm shadow-blue-200">
                        Restock
                      </button>
                    </div>
                  );
                })
              )}
            </div>

            <div className="px-5 py-3 border-t border-line flex items-center justify-end">
              <Link to="/admin/stock" className="text-xs text-forest hover:text-forest-2 font-semibold flex items-center gap-1 transition-colors">
                View all inventory <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            </div>
          </div>
          </div>

          {/* Right Column */}
          <div className="flex flex-col gap-4">
            {/* Accountability Requirements */}
            <div className="bg-surface rounded-card border border-line shadow-sm p-5">
              <div className="flex items-center gap-2 mb-4">
                <div className="w-7 h-7 rounded-lg bg-[#E3ECF3] flex items-center justify-center">
                  <Zap className="w-3.5 h-3.5 text-info" />
                </div>
                <h3 className="text-[14px] font-semibold text-ink">Accountability Queue</h3>
              </div>
              <div className="space-y-3.5">
                <div className="flex items-start gap-3 p-3 rounded-card bg-[#E3F1EA] border border-ok/30">
                  <CheckCircle className="w-4 h-4 text-ok shrink-0 mt-0.5" />
                  <div>
                    <p className="text-sm font-semibold text-[#1B5A3F]">Dispatch Received</p>
                    <p className="text-xs text-ok mt-0.5">Tony Martin · 10:34am · 04:27 Sec</p>
                  </div>
                </div>
                <div className="flex items-start gap-3 p-3 rounded-card bg-[#FBEFD5] border border-low/30">
                  <Clock className="w-4 h-4 text-low shrink-0 mt-0.5" />
                  <div>
                    <p className="text-sm font-semibold text-[#7A4E0C]">On-site Payment Pending</p>
                    <p className="text-xs text-low mt-0.5">Client Pay: ₹12,843 · Accept or Reject</p>
                  </div>
                </div>
                <div className="flex items-start gap-3 p-3 rounded-card bg-[#F6E1DC] border border-bad/30">
                  <AlertTriangle className="w-4 h-4 text-bad shrink-0 mt-0.5" />
                  <div>
                    <p className="text-sm font-semibold text-[#8F2F22]">Open Register Shift</p>
                    <p className="text-xs text-bad mt-0.5">Manager action needed. Confirm ending time.</p>
                  </div>
                </div>
              </div>
            </div>

            {/* Register & Cashier Audit */}
            <div className="bg-surface rounded-card border border-line shadow-sm p-5">
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-[14px] font-semibold text-ink">Register Audit</h3>
                <StatusBadge status="Active" variant="success" dot size="sm" />
              </div>
              <div className="flex items-center gap-3 mb-3">
                <div className="w-9 h-9 rounded-card bg-sunk flex items-center justify-center font-bold text-sm text-ink-2">
                  #4
                </div>
                <div>
                  <p className="text-sm font-semibold text-ink">Station ID #4</p>
                  <p className="text-xs text-ink-3">Cashier: Maria Gonzalez</p>
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3 pt-3 border-t border-line">
                <div className="bg-paper rounded-card p-3">
                  <p className="text-[10px] text-ink-3 font-semibold uppercase tracking-wide mb-1">Float In</p>
                  <p className="font-mono font-bold text-ink text-sm">₹5,000</p>
                </div>
                <div className="bg-forest-tint rounded-card p-3">
                  <p className="text-[10px] text-forest font-semibold uppercase tracking-wide mb-1">Current Total</p>
                  <p className="font-mono font-bold text-forest-2 text-sm">₹42,650</p>
                </div>
              </div>
            </div>

            {/* Wholesale Desk Discounts */}
            <div className="bg-surface rounded-card border border-line shadow-sm p-5">
              <div className="flex items-center justify-between mb-1">
                <h3 className="text-[14px] font-semibold text-ink">Wholesale Discounts</h3>
                <span className="text-[11px] text-ink-3 font-medium">Desk #6</span>
              </div>
              <p className="text-xs text-ink-3 mb-4">8.6 avg discount applied today</p>
              <div className="space-y-2.5">
                {[
                  { name: 'Valley Dairy Co.', discount: 15, amount: 18240 },
                  { name: 'Apex PantFood', discount: 12, amount: 24000 },
                  { name: 'Harland Beverage', discount: 10, amount: 19000 },
                ].map((item, i) => (
                  <div
                    key={i}
                    className="flex items-center justify-between py-2.5 border-b border-line last:border-0"
                  >
                    <div>
                      <p className="text-sm font-semibold text-ink">{item.name}</p>
                      <p className="text-xs text-ink-3 mt-0.5">
                        <span className="text-ok font-semibold">{item.discount}%</span> tier discount
                      </p>
                    </div>
                    <p className="text-sm font-mono font-bold text-ink">
                      {formatCurrency(item.amount)}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>
    </DashboardLayout>
  );
}
