"use client";

import Link from "next/link";
import { useMemo } from "react";
import { ArrowRight } from "lucide-react";
import { formatDate, formatPKR } from "@/lib/format";
import { ORDER_STATUSES, PAYMENT_STATUSES, paymentLabel, statusLabel } from "@/lib/commerce/orders";
import { dailyRevenue, paymentCounts, revenueOf, statusCounts, topProducts } from "@/lib/admin/stats";
import { useLiveCatalog } from "@/lib/commerce/live";
import { useBackendLive } from "@/components/backend/BackendProvider";
import { useAdminOrders } from "@/lib/commerce/useOrders";
import { BarList, RevenueChart } from "./Charts";
import { AdminPage, Card, Pill, StatTile, rowCls, td, th, tableWrap } from "./ui";
import { statusTone, payTone } from "./tones";

const LOW = 5;

export function Overview() {
  const feed = useAdminOrders();
  const orders = feed.orders;
  const live = useBackendLive();
  const catalog = useLiveCatalog();

  const m = useMemo(() => {
    const live = orders.filter((o) => o.status !== "cancelled");
    const revenue = revenueOf(orders);
    return {
      revenue,
      count: orders.length,
      aov: live.length ? revenue / live.length : 0,
      toProcess: orders.filter((o) => o.status === "pending" || o.status === "confirmed").length,
      // cash on delivery: what the couriers still have to collect for orders that are not cancelled and not paid yet
      toCollect: orders.filter((o) => o.paymentStatus === "unpaid" && o.status !== "cancelled").reduce((sum, o) => sum + o.total, 0),
      daily: dailyRevenue(orders, 30),
      status: statusCounts(orders),
      payment: paymentCounts(orders),
      top: topProducts(orders, 6),
      recent: [...orders].sort((a, b) => b.createdAt.localeCompare(a.createdAt)).slice(0, 8),
    };
  }, [orders]);
  const low = useMemo(() => catalog.filter((p) => p.stock <= LOW).sort((a, b) => a.stock - b.stock), [catalog]);

  if (!feed.ready) return <div className="h-[28rem] animate-pulse rounded-[2rem] bg-ink/6" role="status" aria-label="Loading the overview" />;

  return (
    <AdminPage title="Overview" intro={live ? "How the shop is doing, from your real orders." : "How the shop is doing. Orders include sample history, and anything you place in the store appears here too."}>
      <ul className="grid grid-cols-2 gap-4 xl:grid-cols-5">
        <li><StatTile label="Revenue" value={formatPKR(m.revenue)} hint="Excludes cancelled orders" /></li>
        <li><StatTile label="Orders" value={m.count} hint={`${formatPKR(m.aov)} average`} /></li>
        <li><StatTile label="To process" value={m.toProcess} hint="Placed or confirmed" tone={m.toProcess > 6 ? "warn" : undefined} /></li>
        <li><StatTile label="Cash to collect" value={formatPKR(m.toCollect)} hint="Open orders, pay on delivery" /></li>
        <li className="col-span-2 xl:col-span-1"><StatTile label="Low stock" value={low.length} hint={`${LOW} or fewer left`} tone={low.length ? "warn" : undefined} /></li>
      </ul>

      <div className="mt-6 grid gap-6 xl:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)]">
        <Card title="Revenue, last 30 days"><RevenueChart data={m.daily} /></Card>
        <div className="grid gap-6">
          <Card title="Orders by status">
            <BarList ariaLabel="Orders by status" rows={[...ORDER_STATUSES.map((s) => ({ label: s.label, value: m.status[s.id] ?? 0 })), { label: statusLabel("cancelled"), value: m.status.cancelled ?? 0 }]} />
          </Card>
          <Card title="Payment status">
            <BarList ariaLabel="Orders by payment status" rows={PAYMENT_STATUSES.map((s) => ({ label: s.label, value: m.payment[s.id] ?? 0 }))} />
          </Card>
        </div>
      </div>

      <div className="mt-6 grid gap-6 xl:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)]">
        <Card title="Latest orders" flush actions={<Link href="/admin/orders" className="inline-flex items-center gap-1.5 text-sm font-bold underline-offset-4 hover:underline">All orders <ArrowRight className="h-4 w-4" /></Link>}>
          <div className={tableWrap}>
            <table className="mt-3 w-full">
              <caption className="sr-only">Latest orders</caption>
              <thead><tr><th className={th}>Order</th><th className={th}>Customer</th><th className={th}>Status</th><th className={th}>Payment</th><th className={`${th} text-right`}>Total</th></tr></thead>
              <tbody>
                {m.recent.map((o) => (
                  <tr key={o.id} className={rowCls}>
                    <td className={td}><Link href={`/admin/orders/${o.id}`} className="font-bold underline-offset-4 hover:underline">{o.number}</Link><span className="block text-xs text-ink-soft">{formatDate(o.createdAt)}</span></td>
                    <td className={td}>{o.customer.name}<span className="block text-xs text-ink-soft">{o.shipping.city}</span></td>
                    <td className={td}><Pill tone={statusTone(o.status)}>{statusLabel(o.status)}</Pill></td>
                    <td className={td}><Pill tone={payTone(o.paymentStatus)}>{paymentLabel(o.paymentStatus)}</Pill></td>
                    <td className={`${td} text-right font-bold tabular-nums`}>{formatPKR(o.total)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
        <div className="grid content-start gap-6">
          <Card title="Best sellers">
            <ol className="space-y-3.5">
              {m.top.map((p, i) => (
                <li key={p.productId} className="flex items-center gap-3.5 text-sm">
                  <span className="grid h-7 w-7 shrink-0 place-items-center rounded-full bg-ink/8 text-xs font-extrabold">{i + 1}</span>
                  <span className="min-w-0 flex-1 truncate font-semibold">{p.name}</span>
                  <span className="shrink-0 tabular-nums text-ink-soft">{p.units} sold</span>
                </li>
              ))}
            </ol>
          </Card>
          <Card title="Low stock" actions={<Link href="/admin/inventory" className="text-sm font-bold underline-offset-4 hover:underline">Inventory</Link>}>
            {low.length === 0 ? <p className="text-sm text-ink-soft">Everything is well stocked.</p> : (
              <ul className="space-y-3">
                {low.slice(0, 6).map((p) => (
                  <li key={p.id} className="flex items-center justify-between gap-3 text-sm">
                    <span className="min-w-0 truncate font-semibold">{p.name}</span>
                    <Pill tone={p.stock === 0 ? "bad" : "warn"}>{p.stock === 0 ? "Sold out" : `${p.stock} left`}</Pill>
                  </li>
                ))}
              </ul>
            )}
          </Card>
        </div>
      </div>
    </AdminPage>
  );
}
