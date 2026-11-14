/**
 * Supervisor Dashboard
 * Overview with live stats, pending orders, and quick navigation
 */

import { useState, useEffect, useMemo } from "react";
import { useNavigate } from "react-router-dom";
import { motion } from "framer-motion";
import {
  Package,
  ClipboardList,
  ArrowRight,
  RefreshCw,
} from "lucide-react";
import { DashboardLayout } from "../../components/layout";
import { useAuth } from "../../context/AuthContext";
import { Button, Card, Badge, Skeleton } from "../../components/ui";
import {
  fadeVariants,
} from "../../utils/animations";
import { supervisorService } from "../../services/supervisor.service";
import toast from "react-hot-toast";
import { usePageMeta } from "../../hooks/usePageMeta";

/** Queue columns follow the real backend order statuses. */
const COLUMNS: { key: string; statuses: string[]; label: string; dot: string }[] = [
  { key: "confirmed", statuses: ["confirmed"], label: "New orders", dot: "bg-info" },
  { key: "preparing", statuses: ["preparing"], label: "Preparing", dot: "bg-low" },
  { key: "packed", statuses: ["packed"], label: "Packed", dot: "bg-forest" },
  { key: "assigned", statuses: ["assigned", "in_transit"], label: "With delivery", dot: "bg-ok" },
];

export function SupervisorDashboard() {
  usePageMeta({
    title: "Supervisor dashboard",
    description: "See new, preparing, packed and assigned orders at a glance.",
    noindex: true,
  });
  const navigate = useNavigate();
  const { user } = useAuth();
  const [orders, setOrders] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [greeting, setGreeting] = useState("Good day");

  useEffect(() => {
    const hour = new Date().getHours();
    if (hour < 12) setGreeting("Good morning");
    else if (hour < 17) setGreeting("Good afternoon");
    else setGreeting("Good evening");
  }, []);

  const loadOrders = async () => {
    try {
      setLoading(true);
      const res = await supervisorService.getAllOrders({ limit: 100 });
      const data = res?.data;
      const list = Array.isArray(data) ? data : data?.orders || [];
      setOrders(list);
    } catch (err) {
      console.error("Failed to load orders:", err);
      toast.error("Failed to load orders");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadOrders();
  }, []);

  const stats = useMemo(() => {
    const confirmed = orders.filter((o) => o.orderStatus === "confirmed").length;
    const preparing = orders.filter((o) => o.orderStatus === "preparing").length;
    const packed = orders.filter((o) => o.orderStatus === "packed").length;
    const assigned = orders.filter((o) => o.orderStatus === "assigned").length;
    return { confirmed, preparing, packed, assigned, total: orders.length };
  }, [orders]);

  if (loading && orders.length === 0) {
    return (
      <DashboardLayout title="Dashboard" subtitle="Supervisor overview">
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
    <DashboardLayout title="Dashboard" subtitle="Supervisor overview">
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
              {user?.name || user?.email?.split("@")[0] || "Supervisor"}
            </h1>
            <p className="text-gold-tint/85 mt-2 text-sm">
              You have{" "}
              <span className="text-white font-semibold">
                {stats.confirmed + stats.preparing}
              </span>{" "}
              orders needing attention
            </p>
          </div>
          <div className="relative z-10 mt-4 flex flex-col sm:flex-row gap-3">
            <Button
              size="sm"
              className="w-full sm:w-auto bg-surface/10 hover:bg-surface/20 text-white border-white/20"
              variant="outline"
              onClick={() => navigate("/supervisor/orders")}
            >
              <ClipboardList className="w-4 h-4 mr-2" />
              View All Orders
            </Button>
            <Button
              size="sm"
              className="w-full sm:w-auto bg-surface/10 hover:bg-surface/20 text-white border-white/20"
              variant="outline"
              onClick={loadOrders}
            >
              <RefreshCw className="w-4 h-4 mr-2" />
              Refresh
            </Button>
          </div>
        </div>

        {/* Order queue */}
        <section aria-label="Order queue">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="font-display text-xl font-semibold text-ink">Order queue</h2>
            <Badge variant="warning">{stats.confirmed + stats.preparing} need action</Badge>
          </div>
          <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
            {COLUMNS.map((col) => {
              const items = orders
                .filter((o) => col.statuses.includes(o.orderStatus))
                .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
              return (
                <div key={col.key} className="rounded-card border border-line bg-sunk/60 p-3">
                  <div className="mb-3 flex items-center justify-between px-1">
                    <h3 className="flex items-center gap-2 text-sm font-semibold text-ink">
                      <span className={`h-2 w-2 rounded-full ${col.dot}`} aria-hidden="true" />
                      {col.label}
                    </h3>
                    <span className="font-mono text-sm tabular-nums text-ink-2">{items.length}</span>
                  </div>
                  {items.length === 0 ? (
                    <p className="rounded-ctl border border-dashed border-line px-3 py-6 text-center text-xs text-ink-2">
                      Nothing here
                    </p>
                  ) : (
                    <ul className="space-y-2">
                      {items.slice(0, 6).map((order) => (
                        <li key={order.id}>
                          <button
                            type="button"
                            onClick={() => navigate(`/supervisor/orders/${order.id}`)}
                            className="w-full rounded-ctl border border-line bg-surface p-3 text-left transition-shadow hover:shadow-soft focus:outline-none focus-visible:ring-2 focus-visible:ring-forest/40"
                          >
                            <p className="font-mono text-sm font-medium text-ink">
                              {order.orderNumber ? `#${order.orderNumber}` : `#${order.id.slice(0, 8)}`}
                            </p>
                            {(order.customerName || order.deliveryAddress?.name) && (
                              <p className="mt-1 truncate text-sm font-medium text-ink">
                                {order.customerName || order.deliveryAddress?.name}
                              </p>
                            )}
                            <p className="mt-0.5 text-sm text-ink-2">
                              ₹{order.totalAmount?.toFixed?.(2) || order.totalAmount}
                              {(order.items?.length ?? order.itemCount) ? (
                                <span className="text-ink-3">
                                  {" "}
                                  · {order.items?.length ?? order.itemCount} item
                                  {(order.items?.length ?? order.itemCount) === 1 ? "" : "s"}
                                </span>
                              ) : null}
                            </p>
                            <p className="mt-0.5 text-xs text-ink-3">
                              {new Date(order.createdAt).toLocaleString("en-IN", {
                                day: "numeric",
                                month: "short",
                                hour: "2-digit",
                                minute: "2-digit",
                              })}
                            </p>
                          </button>
                        </li>
                      ))}
                    </ul>
                  )}
                  {items.length > 6 && (
                    <button
                      type="button"
                      onClick={() => navigate("/supervisor/orders")}
                      className="mt-3 flex w-full items-center justify-center gap-1 text-xs font-semibold text-forest hover:underline"
                    >
                      View all {items.length}
                      <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                    </button>
                  )}
                </div>
              );
            })}
          </div>
        </section>

        {/* Quick Stats Summary */}
        <Card className="p-6 bg-paper border-line">
          <div className="flex items-center gap-3 mb-1">
            <Package className="w-5 h-5 text-ink-2" />
            <h3 className="font-semibold text-ink">Today's Overview</h3>
          </div>
          <p className="text-sm text-ink-2">
            {stats.confirmed} new orders waiting,{" "}
            {stats.preparing} in preparation,{" "}
            {stats.packed} packed and ready,{" "}
            {stats.assigned} assigned for delivery.
          </p>
        </Card>
      </motion.div>
    </DashboardLayout>
  );
}
