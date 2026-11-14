/**
 * Delivery Partner Dashboard
 * Modern overview with live stats, pending actions, and quick navigation
 */

import { useState, useEffect, useMemo, useCallback } from "react";
import { useNavigate } from "react-router-dom";
import { motion } from "framer-motion";
import {
  Package,
  Truck,
  CheckCircle,
  Clock,
  ArrowRight,
  MapPin,
  User,
  RefreshCw,
  Banknote,
  Phone,
  Navigation,
} from "lucide-react";
import { DashboardLayout } from "../../components/layout";
import { useDeliveries } from "../../hooks/useDeliveries";
import { useAuth } from "../../context/AuthContext";
import { Button, Card, Badge, Skeleton, StatusBadge } from "../../components/ui";
import {
  deliveryService,
  isCashPendingReturn,
  type PartnerDeliveryStats,
} from "../../services/delivery.service";
import { useSocketEvent } from "../../context/SocketContext";
import type { Notification } from "../../services/notification.service";
import {
  fadeVariants,
  listContainerVariants,
  listItemVariants,
} from "../../utils/animations";
import { usePageMeta } from "../../hooks/usePageMeta";
import { ErrorState } from "../../components/ui/ErrorState";

const STATUS_COLORS: Record<string, string> = {
  assigned: "bg-low",
  accepted: "bg-forest",
  in_transit: "bg-info",
  delivered: "bg-ok",
  cash_pending: "bg-low",
};

function mapsUrl(d: { deliveryAddress: { lat?: number; lng?: number; addressLine1: string; city: string; state: string; postalCode: string } }): string {
  const a = d.deliveryAddress;
  const dest =
    typeof a.lat === "number" && typeof a.lng === "number"
      ? `${a.lat},${a.lng}`
      : [a.addressLine1, a.city, a.state, a.postalCode].filter(Boolean).join(", ");
  return `https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(dest)}`;
}

export function DeliveryDashboard() {
  usePageMeta({
    title: "Today's deliveries",
    description: "See your next stop, progress and pending deliveries for today.",
    noindex: true,
  });
  const navigate = useNavigate();
  const { user } = useAuth();
  const { deliveries, loading, error, loadDeliveries } = useDeliveries({
    autoLoad: true,
  });
  const [greeting, setGreeting] = useState("Good day");
  const [serverStats, setServerStats] = useState<PartnerDeliveryStats | null>(null);

  // Counts across all deliveries (the list itself is paginated)
  const loadStats = useCallback(async () => {
    try {
      const res = await deliveryService.getMyStats();
      setServerStats(res.data);
    } catch {
      setServerStats(null);
    }
  }, []);

  useEffect(() => {
    deliveryService
      .getMyStats()
      .then((res) => setServerStats(res.data))
      .catch(() => setServerStats(null));
  }, []);

  const refreshAll = useCallback(() => {
    loadDeliveries();
    loadStats();
  }, [loadDeliveries, loadStats]);

  // Supervisor confirming a cash handover (or any delivery update) changes the counts
  useSocketEvent<Notification>("notification:new", refreshAll);

  useEffect(() => {
    const hour = new Date().getHours();
    if (hour < 12) setGreeting("Good morning");
    else if (hour < 17) setGreeting("Good afternoon");
    else setGreeting("Good evening");
  }, []);

  const stats = useMemo(() => {
    if (serverStats) {
      return {
        assigned: serverStats.assignedDeliveries,
        accepted: serverStats.acceptedDeliveries,
        inTransit: serverStats.inTransitDeliveries,
        successful: serverStats.successfulDeliveries,
        cashPending: serverStats.cashPendingDeliveries,
        cashPendingAmount: serverStats.cashPendingAmount,
        total: serverStats.totalDeliveries,
      };
    }
    const cashPendingList = deliveries.filter(isCashPendingReturn);
    return {
      assigned: deliveries.filter((d) => d.status === "assigned").length,
      accepted: deliveries.filter((d) => d.status === "accepted").length,
      inTransit: deliveries.filter((d) => d.status === "in_transit").length,
      // A delivery only counts as successful once its COD cash reached the supervisor
      successful:
        deliveries.filter((d) => d.status === "delivered").length - cashPendingList.length,
      cashPending: cashPendingList.length,
      cashPendingAmount: cashPendingList.reduce(
        (sum, d) => sum + (d.totalAmount ?? d.orderAmount ?? 0),
        0,
      ),
      total: deliveries.length,
    };
  }, [deliveries, serverStats]);

  const pendingActions = useMemo(() => {
    return deliveries.filter(
      (d) =>
        ["assigned", "accepted", "in_transit"].includes(d.status) ||
        isCashPendingReturn(d),
    );
  }, [deliveries]);

  // In-transit first, then accepted, then assigned (cash-return-only items are not a stop).
  const nextStop = useMemo(() => {
    const order = ["in_transit", "accepted", "assigned"];
    return (
      [...pendingActions]
        .filter((d) => order.includes(d.status) && !isCashPendingReturn(d))
        .sort((a, b) => order.indexOf(a.status) - order.indexOf(b.status))[0] ?? null
    );
  }, [pendingActions]);

  if (loading && deliveries.length === 0) {
    return (
      <DashboardLayout title="Dashboard" subtitle="Your delivery overview">
        <div className="py-2 space-y-6">
          <Skeleton className="h-32" />
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            {[...Array(4)].map((_, i) => (
              <Skeleton key={i} className="h-28" />
            ))}
          </div>
          <Skeleton className="h-64" />
        </div>
      </DashboardLayout>
    );
  }

  return (
    <DashboardLayout title="Dashboard" subtitle="Your delivery overview">
      <motion.div
        className="py-2 space-y-8"
        variants={fadeVariants}
        initial="hidden"
        animate="visible"
      >
        {/* Welcome Banner */}
        <div className="relative overflow-hidden rounded-card bg-forest p-5 sm:p-8 text-gold-tint">
          <div aria-hidden="true" className="pointer-events-none absolute -right-16 -top-16 h-56 w-56 rounded-full border border-gold/40" />
          <div className="relative z-10">
            <p className="text-gold-tint text-sm font-medium">{greeting}</p>
            <h1 className="font-display text-3xl font-semibold mt-1 text-white">
              {user?.name || user?.email?.split("@")[0] || "Delivery Partner"}
            </h1>
            <p className="text-gold-tint/85 mt-2 text-sm">
              You have{" "}
              <span className="text-white font-semibold">
                {stats.assigned + stats.accepted + stats.inTransit}
              </span>{" "}
              active deliveries today
            </p>
          </div>
          <div className="relative z-10 mt-4 flex flex-col sm:flex-row gap-3">
            <Button
              size="sm"
              className="w-full sm:w-auto bg-surface/10 hover:bg-surface/20 text-white border-white/20"
              variant="outline"
              onClick={() => navigate("/delivery/deliveries")}
            >
              <Package className="w-4 h-4 mr-2" />
              View All Deliveries
            </Button>
            <Button
              size="sm"
              className="w-full sm:w-auto bg-surface/10 hover:bg-surface/20 text-white border-white/20"
              variant="outline"
              onClick={refreshAll}
            >
              <RefreshCw className="w-4 h-4 mr-2" />
              Refresh
            </Button>
          </div>
        </div>

        {/* Today's progress + next stop */}
        <section aria-label="Delivery progress" className="space-y-4">
          <div className="rounded-card border border-line bg-surface p-4">
            <div className="flex items-baseline justify-between">
              <h2 className="font-display text-lg font-semibold text-ink">Delivery progress</h2>
              <p className="font-mono text-sm tabular-nums text-ink-2">
                {stats.successful} of {stats.total} completed (all time)
              </p>
            </div>
            <div
              className="mt-3 h-2 overflow-hidden rounded-full bg-sunk"
              role="progressbar"
              aria-valuemin={0}
              aria-valuemax={stats.total}
              aria-valuenow={Math.min(stats.successful, stats.total)}
              aria-label="Deliveries completed"
            >
              <div
                className="h-full rounded-full bg-forest transition-[width] duration-500"
                style={{ width: `${stats.total > 0 ? Math.min(100, (stats.successful / stats.total) * 100) : 0}%` }}
              />
            </div>
          </div>

          {nextStop && (
            <div className="rounded-card border border-gold bg-surface p-4">
              <div className="flex items-center justify-between gap-2">
                <StatusBadge
                  status={nextStop.status}
                  label={nextStop.status === "accepted" ? "Accepted" : undefined}
                  variant={nextStop.status === "accepted" ? "info" : undefined}
                />
                <span className="font-mono text-sm text-ink-2">
                  {nextStop.orderNumber ? `#${nextStop.orderNumber}` : `#${nextStop.id.slice(0, 8)}`}
                </span>
              </div>
              <p className="mt-2 text-xs font-semibold uppercase tracking-[0.14em] text-gold-ink">Next stop</p>
              <p className="mt-1 text-lg font-semibold text-ink">{nextStop.customerName}</p>
              <p className="text-sm text-ink-2">
                {nextStop.deliveryAddress.addressLine1}
                {nextStop.deliveryAddress.addressLine2 ? `, ${nextStop.deliveryAddress.addressLine2}` : ""},{" "}
                {nextStop.deliveryAddress.city}
              </p>
              <div className="mt-3 grid grid-cols-2 gap-3">
                {nextStop.customerPhone ? (
                  <a
                    href={`tel:${nextStop.customerPhone}`}
                    className="flex h-12 items-center justify-center gap-2 rounded-ctl border border-line bg-surface text-sm font-semibold text-ink hover:bg-sunk"
                  >
                    <Phone className="h-4 w-4" aria-hidden="true" />
                    Call
                  </a>
                ) : (
                  <span />
                )}
                <a
                  href={mapsUrl(nextStop)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex h-12 items-center justify-center gap-2 rounded-ctl bg-gold-btn text-sm font-semibold text-white hover:bg-gold-ink"
                >
                  <Navigation className="h-4 w-4" aria-hidden="true" />
                  Navigate
                </a>
              </div>
              <button
                type="button"
                onClick={() => navigate(`/delivery/deliveries/${nextStop.id}`)}
                className="mt-3 flex h-12 w-full items-center justify-center gap-2 rounded-ctl bg-forest text-sm font-semibold text-white hover:bg-forest-2"
              >
                Open delivery
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>
          )}
        </section>

        {/* Cash to return to the supervisor */}
        {stats.cashPending > 0 && (
          <Card className="p-5 border-2 border-low/30 bg-[#FBEFD5] flex items-center gap-4">
            <div className="w-12 h-12 rounded-card bg-low flex items-center justify-center shrink-0">
              <Banknote className="w-6 h-6 text-white" />
            </div>
            <div className="min-w-0 flex-1">
              <p className="font-bold text-[#7A4E0C]">
                Return ₹{stats.cashPendingAmount.toLocaleString("en-IN")} cash to your supervisor
              </p>
              <p className="text-sm text-[#7A4E0C]/80">
                {stats.cashPending} {stats.cashPending === 1 ? "delivery is" : "deliveries are"} pending.
                They count as successful once the supervisor confirms receiving the cash.
              </p>
            </div>
          </Card>
        )}

        {/* Stats Grid */}
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-4">
          {[
            {
              label: "Awaiting Accept",
              value: stats.assigned,
              icon: Clock,
              gradient: STATUS_COLORS.assigned,
            },
            {
              label: "Accepted",
              value: stats.accepted,
              icon: CheckCircle,
              gradient: STATUS_COLORS.accepted,
            },
            {
              label: "In Transit",
              value: stats.inTransit,
              icon: Truck,
              gradient: STATUS_COLORS.in_transit,
            },
            {
              label: "Successful",
              value: stats.successful,
              icon: CheckCircle,
              gradient: STATUS_COLORS.delivered,
            },
            {
              label: "Cash to Return",
              value: stats.cashPending,
              icon: Banknote,
              gradient: STATUS_COLORS.cash_pending,
            },
          ].map((stat) => {
            const Icon = stat.icon;
            return (
              <motion.div
                key={stat.label}
                whileHover={{ y: -2 }}
                transition={{ duration: 0.2 }}
              >
                <Card className="relative overflow-hidden p-4 sm:p-5 border-0 shadow-lg">
                  <div
                    className={`absolute inset-0 ${stat.gradient} opacity-5`}
                  />
                  <div className="relative z-10">
                    <div
                      className={`w-10 h-10 rounded-card ${stat.gradient} flex items-center justify-center mb-3`}
                    >
                      <Icon className="w-5 h-5 text-white" />
                    </div>
                    <p className="text-2xl sm:text-3xl font-bold text-ink">
                      {stat.value}
                    </p>
                    <p className="text-xs text-ink-2 mt-1 font-medium">
                      {stat.label}
                    </p>
                  </div>
                </Card>
              </motion.div>
            );
          })}
        </div>

        {/* Pending Actions */}
        <div>
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-lg font-bold text-ink">
              Pending Actions
            </h2>
            {pendingActions.length > 0 && (
              <Badge variant="warning">{pendingActions.length} pending</Badge>
            )}
          </div>

          {error && deliveries.length === 0 ? (
            <ErrorState message={error} onRetry={refreshAll} />
          ) : pendingActions.length === 0 ? (
            <Card className="p-8 text-center">
              <div className="w-16 h-16 rounded-card bg-[#E3F1EA] flex items-center justify-center mx-auto mb-4">
                <CheckCircle className="w-8 h-8 text-ok" />
              </div>
              <h3 className="font-semibold text-ink text-lg">
                All caught up!
              </h3>
              <p className="text-sm text-ink-2 mt-1">
                No pending deliveries right now.
              </p>
            </Card>
          ) : (
            <motion.div
              className="space-y-3"
              variants={listContainerVariants}
              initial="hidden"
              animate="visible"
            >
              {pendingActions.slice(0, 5).map((delivery) => (
                <motion.div key={delivery.id} variants={listItemVariants}>
                  <Card
                    className="p-4 hover:shadow-md transition-all cursor-pointer group border-l-4"
                    style={{
                      borderLeftColor: isCashPendingReturn(delivery)
                        ? "#935F10"
                        : delivery.status === "assigned"
                          ? "#B8893B"
                          : delivery.status === "accepted"
                            ? "#1F3D36"
                            : "#3E6A8A",
                    }}
                    onClick={() =>
                      navigate(`/delivery/deliveries/${delivery.id}`)
                    }
                  >
                    <div className="flex items-center justify-between">
                      <div className="flex-1 min-w-0">
                        <div className="flex flex-wrap items-center gap-2 sm:gap-3">
                          <h3 className="font-semibold text-ink truncate min-w-0">
                            {delivery.orderNumber
                              ? `Order #${delivery.orderNumber}`
                              : `#${delivery.id.slice(0, 8)}`}
                          </h3>
                          {isCashPendingReturn(delivery) ? (
                            <Badge variant="warning">
                              Pending · Return ₹
                              {(delivery.totalAmount ?? delivery.orderAmount ?? 0).toLocaleString("en-IN")} to
                              supervisor
                            </Badge>
                          ) : (
                            <StatusBadge
                              status={delivery.status}
                              label={delivery.status === "accepted" ? "Accepted" : undefined}
                              variant={delivery.status === "accepted" ? "info" : undefined}
                            />
                          )}
                        </div>
                        <div className="flex items-center gap-4 mt-2 text-sm text-ink-2">
                          <span className="flex items-center gap-1">
                            <User className="w-3.5 h-3.5" />
                            {delivery.customerName}
                          </span>
                          <span className="flex items-center gap-1">
                            <MapPin className="w-3.5 h-3.5" />
                            {delivery.deliveryAddress.city}
                          </span>
                        </div>
                      </div>
                      <ArrowRight className="w-5 h-5 text-ink-3 group-hover:text-forest transition-colors flex-shrink-0" />
                    </div>
                  </Card>
                </motion.div>
              ))}

              {pendingActions.length > 5 && (
                <Button
                  variant="outline"
                  className="w-full"
                  onClick={() => navigate("/delivery/deliveries")}
                >
                  View all {pendingActions.length} pending deliveries
                  <ArrowRight className="w-4 h-4 ml-2" />
                </Button>
              )}
            </motion.div>
          )}
        </div>

        {/* Quick Stats Summary */}
        <Card className="p-6 bg-paper border-line">
          <div className="flex items-center gap-3 mb-1">
            <Package className="w-5 h-5 text-ink-2" />
            <h3 className="font-semibold text-ink">Total Deliveries</h3>
          </div>
          <p className="text-sm text-ink-2">
            You have successfully completed{" "}
            <span className="font-semibold text-ink">
              {stats.successful}
            </span>{" "}
            out of{" "}
            <span className="font-semibold text-ink">{stats.total}</span>{" "}
            total deliveries assigned to you.
          </p>
        </Card>
      </motion.div>
    </DashboardLayout>
  );
}
