/**
 * Deliveries Page (Delivery Partner)
 * View and manage assigned deliveries
 */

import { useState, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { 
  Package, Filter, MapPin, Phone, User, ChevronRight,
  Clock, CheckCircle, Truck, AlertCircle, Banknote
} from 'lucide-react';
import { DashboardLayout } from '../../components/layout';
import { useDeliveries } from '../../hooks/useDeliveries';
import { 
  Button, EmptyState, Badge, 
  Skeleton, Card 
} from '../../components/ui';
import { fadeVariants, listContainerVariants, listItemVariants } from '../../utils/animations';
import { formatDate } from '../../utils/date';
import { isCashPendingReturn, type Delivery } from '../../services/delivery.service';
import { filterByTab, type DeliveryTab } from '../../lib/deliveryTabs';
import { usePageMeta } from "../../hooks/usePageMeta";
import { colorClasses, statusBadgeVariant } from '../../lib/status';
import { ErrorState } from '../../components/ui/ErrorState';

// Delivered COD orders aren't successful until the supervisor confirms the cash handover
const CASH_PENDING_CONFIG = { label: 'Pending · Return Cash', color: 'yellow', icon: Banknote };

const amountOf = (d: Delivery) => d.totalAmount ?? d.orderAmount ?? 0;

const DELIVERY_STATUS_CONFIG = {
  pending: { label: 'Pending', color: 'gray', icon: Clock },
  assigned: { label: 'Assigned', color: 'yellow', icon: AlertCircle },
  accepted: { label: 'Accepted', color: 'blue', icon: CheckCircle },
  in_transit: { label: 'In Transit', color: 'purple', icon: Truck },
  delivered: { label: 'Delivered', color: 'green', icon: CheckCircle },
  failed: { label: 'Failed', color: 'red', icon: AlertCircle },
};

export function Deliveries() {
  usePageMeta({
    title: "My deliveries",
    description: "View and manage your assigned, in-transit and completed deliveries.",
    noindex: true,
  });
  const navigate = useNavigate();
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [tab, setTab] = useState<DeliveryTab>('today');
  
  const { deliveries, loading, error, loadDeliveries } = useDeliveries({
    autoLoad: true,
  });

  // Filter deliveries based on status
  const tabbed = useMemo(() => filterByTab(deliveries, tab, isCashPendingReturn), [deliveries, tab]);
  const tabCounts = useMemo(
    () => ({
      today: filterByTab(deliveries, 'today', isCashPendingReturn).length,
      completed: filterByTab(deliveries, 'completed', isCashPendingReturn).length,
      history: deliveries.length,
    }),
    [deliveries],
  );

  const filteredDeliveries = useMemo(() => {
    if (statusFilter === 'all') return tabbed;
    if (statusFilter === 'cash_pending') return tabbed.filter(isCashPendingReturn);
    if (statusFilter === 'delivered') {
      return tabbed.filter(d => d.status === 'delivered' && !isCashPendingReturn(d));
    }
    return tabbed.filter(delivery => delivery.status === statusFilter);
  }, [tabbed, statusFilter]);

  // Calculate delivery statistics
  const stats = useMemo(() => {
    const totalDeliveries = deliveries.length;
    const assignedCount = deliveries.filter(d => d.status === 'assigned').length;
    const acceptedCount = deliveries.filter(d => d.status === 'accepted').length;
    const inTransitCount = deliveries.filter(d => d.status === 'in_transit').length;
    const cashPending = deliveries.filter(isCashPendingReturn);
    const successfulCount = deliveries.filter(d => d.status === 'delivered').length - cashPending.length;
    const cashPendingAmount = cashPending.reduce((sum, d) => sum + amountOf(d), 0);

    return {
      totalDeliveries, assignedCount, acceptedCount, inTransitCount, successfulCount,
      cashPendingCount: cashPending.length, cashPendingAmount,
    };
  }, [deliveries]);

  const handleDeliveryClick = (deliveryId: string) => {
    navigate(`/delivery/deliveries/${deliveryId}`);
  };

  // Loading state
  if (loading && deliveries.length === 0) {
    return (
      <DashboardLayout title="My Deliveries" subtitle="Manage your delivery assignments">
        <div className="py-2 space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-5 gap-4">
            {[...Array(5)].map((_, i) => (
              <Skeleton key={i} className="h-24" />
            ))}
          </div>
          <div className="space-y-4">
            {[...Array(3)].map((_, i) => (
              <Skeleton key={i} className="h-32" />
            ))}
          </div>
        </div>
      </DashboardLayout>
    );
  }

  // Failed to load: show a retry, not a misleading empty list
  if (error && deliveries.length === 0) {
    return (
      <DashboardLayout title="My Deliveries" subtitle="Manage your delivery assignments">
        <ErrorState message={error} onRetry={() => loadDeliveries()} />
      </DashboardLayout>
    );
  }

  // Empty state
  if (!loading && deliveries.length === 0) {
    return (
      <DashboardLayout title="My Deliveries" subtitle="Manage your delivery assignments">
        <motion.div 
          className="py-8"
          variants={fadeVariants}
          initial="hidden"
          animate="visible"
        >
          <EmptyState
            icon={Package}
            title="No deliveries assigned"
            description="You don't have any delivery assignments yet. Deliveries will appear here once assigned by admin."
          />
        </motion.div>
      </DashboardLayout>
    );
  }

  return (
    <DashboardLayout title="My Deliveries" subtitle="Manage your delivery assignments">
      <motion.div 
        className="py-2 space-y-6"
        variants={fadeVariants}
        initial="hidden"
        animate="visible"
      >
        {/* Cash to return */}
        {stats.cashPendingCount > 0 && (
          <button
            type="button"
            onClick={() => setStatusFilter('cash_pending')}
            className="w-full text-left rounded-card border-2 border-low/30 bg-[#FBEFD5] p-4 sm:p-5 flex items-center gap-4 hover:bg-[#FBEFD5]/70 transition-colors"
          >
            <div className="w-12 h-12 rounded-card bg-[#FBEFD5] flex items-center justify-center shrink-0">
              <Banknote className="w-6 h-6 text-[#7A4E0C]" />
            </div>
            <div className="min-w-0">
              <p className="font-bold text-[#7A4E0C]">
                Return ₹{stats.cashPendingAmount.toLocaleString('en-IN')} cash to your supervisor
              </p>
              <p className="text-sm text-[#7A4E0C]/80">
                {stats.cashPendingCount} {stats.cashPendingCount === 1 ? 'delivery is' : 'deliveries are'} pending
                until the supervisor confirms receiving the cash.
              </p>
            </div>
            <ChevronRight className="w-5 h-5 text-[#7A4E0C] ml-auto shrink-0" />
          </button>
        )}

        {/* Stats Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-3 lg:grid-cols-6 gap-4">
          <Card className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-ink-2">Total</p>
                <p className="text-2xl font-bold text-ink mt-1">{stats.totalDeliveries}</p>
              </div>
              <div className="w-12 h-12 rounded-card bg-forest-tint flex items-center justify-center">
                <Package className="w-6 h-6 text-forest" />
              </div>
            </div>
          </Card>
          
          <Card className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-ink-2">Assigned</p>
                <p className="text-2xl font-bold text-low mt-1">{stats.assignedCount}</p>
              </div>
              <div className="w-12 h-12 rounded-card bg-[#FBEFD5] flex items-center justify-center">
                <AlertCircle className="w-6 h-6 text-low" />
              </div>
            </div>
          </Card>
          
          <Card className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-ink-2">Accepted</p>
                <p className="text-2xl font-bold text-forest mt-1">{stats.acceptedCount}</p>
              </div>
              <div className="w-12 h-12 rounded-card bg-forest-tint flex items-center justify-center">
                <CheckCircle className="w-6 h-6 text-forest" />
              </div>
            </div>
          </Card>
          
          <Card className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-ink-2">In Transit</p>
                <p className="text-2xl font-bold text-info mt-1">{stats.inTransitCount}</p>
              </div>
              <div className="w-12 h-12 rounded-card bg-[#E3ECF3] flex items-center justify-center">
                <Truck className="w-6 h-6 text-info" />
              </div>
            </div>
          </Card>
          
          <Card className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-ink-2">Successful</p>
                <p className="text-2xl font-bold text-ok mt-1">{stats.successfulCount}</p>
              </div>
              <div className="w-12 h-12 rounded-card bg-[#E3F1EA] flex items-center justify-center">
                <CheckCircle className="w-6 h-6 text-ok" />
              </div>
            </div>
          </Card>

          <Card className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-ink-2">Cash to Return</p>
                <p className="text-2xl font-bold text-low mt-1">{stats.cashPendingCount}</p>
              </div>
              <div className="w-12 h-12 rounded-card bg-[#FBEFD5] flex items-center justify-center">
                <Banknote className="w-6 h-6 text-low" />
              </div>
            </div>
          </Card>
        </div>

        {/* Tabs: Today / Completed / History */}
        <div role="tablist" aria-label="Delivery lists" className="grid grid-cols-3 gap-1 rounded-card border border-line bg-sunk p-1">
          {([
            ['today', 'Today'],
            ['completed', 'Completed'],
            ['history', 'History'],
          ] as const).map(([key, label]) => (
            <button
              key={key}
              type="button"
              role="tab"
              aria-selected={tab === key}
              onClick={() => setTab(key)}
              className={`flex min-h-11 items-center justify-center gap-2 rounded-ctl px-2 text-sm font-semibold transition-colors ${
                tab === key ? 'bg-surface text-forest shadow-soft' : 'text-ink-2 hover:text-ink'
              }`}
            >
              {label}
              <span className="font-mono text-xs tabular-nums text-ink-3">{tabCounts[key]}</span>
            </button>
          ))}
        </div>

        {/* Filter */}
        <Card className="p-4">
          <div className="flex items-center gap-4">
            <Filter className="w-4 h-4 text-ink-3" />
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="flex-1 px-4 py-2 border border-line rounded-card focus:ring-2 focus:ring-forest/30 focus:border-forest"
            >
              <option value="all">All Deliveries</option>
              <option value="assigned">Assigned</option>
              <option value="accepted">Accepted</option>
              <option value="in_transit">In Transit</option>
              <option value="cash_pending">Pending · Return Cash</option>
              <option value="delivered">Successful</option>
            </select>
            <Button
              variant="outline"
              size="sm"
              onClick={() => loadDeliveries()}
            >
              Refresh
            </Button>
          </div>
        </Card>

        {/* Deliveries List */}
        {filteredDeliveries.length === 0 ? (
          <Card className="p-8">
            <EmptyState
              icon={AlertCircle}
              title="No deliveries found"
              description="Try adjusting your filter."
            />
          </Card>
        ) : (
          <motion.div 
            className="space-y-4"
            variants={listContainerVariants}
            initial="hidden"
            animate="visible"
          >
            {filteredDeliveries.map((delivery) => {
              const statusConfig = isCashPendingReturn(delivery)
                ? CASH_PENDING_CONFIG
                : DELIVERY_STATUS_CONFIG[delivery.status] ?? DELIVERY_STATUS_CONFIG.pending;
              const StatusIcon = statusConfig.icon;
              
              return (
                <motion.div
                  key={delivery.id}
                  variants={listItemVariants}
                >
                  <Card 
                    className="p-6 hover:shadow-lg transition-all cursor-pointer group"
                    onClick={() => handleDeliveryClick(delivery.id)}
                  >
                    <div className="flex items-start gap-4">
                      {/* Delivery Icon */}
                      <div className={`w-12 h-12 rounded-card ${colorClasses(statusConfig.color).bg} flex items-center justify-center flex-shrink-0`}>
                        <StatusIcon className={`w-6 h-6 ${colorClasses(statusConfig.color).text}`} />
                      </div>

                      {/* Delivery Details */}
                      <div className="flex-1 min-w-0">
                        <div className="flex items-start justify-between gap-4 mb-2">
                          <div>
                            <h3 className="font-semibold text-ink group-hover:text-forest transition-colors">
                              {delivery.orderNumber ? `Order #${delivery.orderNumber}` : `Delivery #${delivery.id.slice(0, 8)}`}
                            </h3>
                            <p className="text-sm text-ink-2 mt-0.5">
                              {delivery.assignedAt ? `Assigned ${formatDate(delivery.assignedAt)}` : 'Recently assigned'}
                            </p>
                          </div>
                          <ChevronRight className="w-5 h-5 text-ink-3 group-hover:text-forest transition-colors" />
                        </div>

                        {/* Customer & Address Info */}
                        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mt-4">
                          <div className="flex items-center gap-2">
                            <User className="w-4 h-4 text-ink-3" />
                            <div>
                              <p className="text-xs text-ink-2">Customer</p>
                              <p className="text-sm font-semibold text-ink">{delivery.customerName}</p>
                            </div>
                          </div>
                          <div className="flex items-center gap-2">
                            <Phone className="w-4 h-4 text-ink-3" />
                            <div>
                              <p className="text-xs text-ink-2">Phone</p>
                              <p className="text-sm font-semibold text-ink">{delivery.customerPhone}</p>
                            </div>
                          </div>
                          <div className="flex items-center gap-2">
                            <MapPin className="w-4 h-4 text-ink-3" />
                            <div>
                              <p className="text-xs text-ink-2">Location</p>
                              <p className="text-sm font-semibold text-ink truncate">
                                {delivery.deliveryAddress.city}, {delivery.deliveryAddress.state}
                              </p>
                            </div>
                          </div>
                        </div>

                        {/* Status Badge */}
                        <div className="mt-4 flex flex-wrap items-center gap-2">
                          <Badge variant={statusBadgeVariant(statusConfig.color)}>
                            {statusConfig.label}
                          </Badge>
                          {delivery.status === 'in_transit' && delivery.deliveryOtpVerifiedAt && (
                            <Badge variant="warning">
                              OTP Verified · Collect Cash
                            </Badge>
                          )}
                          {isCashPendingReturn(delivery) && (
                            <Badge variant="warning">
                              Return ₹{amountOf(delivery).toLocaleString('en-IN')} cash to supervisor
                            </Badge>
                          )}
                        </div>
                      </div>
                    </div>
                  </Card>
                </motion.div>
              );
            })}
          </motion.div>
        )}

        {/* Results Count */}
        {filteredDeliveries.length > 0 && (
          <p className="text-sm text-ink-2 text-center">
            Showing {filteredDeliveries.length} of {tabbed.length} deliveries
          </p>
        )}
      </motion.div>
    </DashboardLayout>
  );
}
