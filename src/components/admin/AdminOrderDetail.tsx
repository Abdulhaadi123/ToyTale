"use client";

import Link from "next/link";
import { useState } from "react";
import { ArrowLeft, Ban } from "lucide-react";
import { formatDateTime } from "@/lib/format";
import { ORDER_STATUSES, PAYMENT_STATUSES, paymentMethodLabel, type OrderStatus, type PaymentStatus } from "@/lib/commerce/orders";
import { orderService } from "@/lib/services";
import { useAdminOrders } from "@/lib/commerce/useOrders";
import { Notice } from "@/components/ui/Form";
import { AddressBlock, OrderItems, OrderTimeline, OrderTotals, PaymentBadge, StatusBadge } from "@/components/orders/OrderParts";
import { AdminPage, Card, Dialog, SmallButton, smallInput } from "./ui";

export function AdminOrderDetail({ id }: { id: string }) {
  const feed = useAdminOrders();
  const order = feed.orders.find((o) => o.id === id);
  const [busy, setBusy] = useState(false);
  const [confirm, setConfirm] = useState(false);
  const [problem, setProblem] = useState("");

  if (!feed.ready) return <div className="h-[24rem] animate-pulse rounded-[2rem] bg-ink/6" role="status" aria-label="Loading the order" />;
  if (!order) {
    return (
      <AdminPage title="Order not found">
        <p className="mb-6 text-ink-soft">We could not find that order. It may have been cleared by resetting the demo data.</p>
        <Link href="/admin/orders" className="font-bold underline underline-offset-4">Back to orders</Link>
      </AdminPage>
    );
  }

  const run = async (fn: () => Promise<void>) => {
    setBusy(true);
    setProblem("");
    try {
      await fn();
    } catch (e) {
      setProblem(e instanceof Error ? e.message : "That didn't work. Please try again.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <AdminPage
      title={`Order ${order.number}`}
      intro={`Placed ${formatDateTime(order.createdAt)} · ${paymentMethodLabel(order.paymentMethod)}${order.source === "sample" ? " · sample order" : ""}`}
      actions={<Link href="/admin/orders" className="inline-flex h-10 items-center gap-2 rounded-full px-4 text-sm font-bold ring-1 ring-ink/20 hover:ring-ink"><ArrowLeft className="h-4 w-4" /> All orders</Link>}
    >
      <div className="grid gap-6 xl:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)]">
        <div className="grid min-w-0 content-start gap-6">
          <Card title="Items">
            <OrderItems order={order} />
            <OrderTotals order={order} className="mt-6 border-t border-ink/10 pt-6" />
          </Card>
          <Card title="Customer & delivery">
            <div className="grid gap-8 sm:grid-cols-3">
              <div>
                <h3 className="eyebrow text-ink-soft">Customer</h3>
                <p className="mt-3 text-[0.95rem] leading-relaxed"><span className="block font-semibold">{order.customer.name}</span>{order.customer.email}<br />{order.customer.phone}</p>
              </div>
              <AddressBlock title="Ship to" address={order.shipping} />
              <AddressBlock title="Bill to" address={order.billing} />
            </div>
            <p className="mt-6 border-t border-ink/10 pt-5 text-sm text-ink-soft">{order.delivery.label} ({order.delivery.eta})</p>
            {order.giftNote && <p className="mt-3 rounded-xl bg-mustard/25 px-4 py-3 text-sm">Gift note: “{order.giftNote}”</p>}
            {order.notes && <p className="mt-3 text-sm">Customer note: {order.notes}</p>}
          </Card>
        </div>

        <div className="grid min-w-0 content-start gap-6">
          <Card title="Manage">
            <div className="flex flex-wrap items-center gap-2"><StatusBadge status={order.status} /><PaymentBadge status={order.paymentStatus} /></div>
            {problem && <Notice tone="error" className="mt-4">{problem}</Notice>}
            <div className="mt-6 grid gap-5">
              <label className="block text-sm font-semibold">
                Order status
                <select value={order.status} disabled={busy} onChange={(e) => run(() => orderService.setStatus(order.id, e.target.value as OrderStatus))} className={`${smallInput} mt-2 w-full`}>
                  {ORDER_STATUSES.map((s) => <option key={s.id} value={s.id}>{s.label}</option>)}
                  <option value="cancelled">Cancelled</option>
                </select>
              </label>
              <label className="block text-sm font-semibold">
                Payment status
                <select value={order.paymentStatus} disabled={busy} onChange={(e) => run(() => orderService.setPayment(order.id, e.target.value as PaymentStatus))} className={`${smallInput} mt-2 w-full`}>
                  {PAYMENT_STATUSES.map((s) => <option key={s.id} value={s.id}>{s.label}</option>)}
                </select>
              </label>
              {order.paymentMethod === "bank-transfer" && order.paymentStatus === "awaiting-transfer" && (
                <SmallButton tone="dark" disabled={busy} onClick={() => run(() => orderService.setPayment(order.id, "paid"))}>Mark transfer as received</SmallButton>
              )}
              {order.status !== "cancelled" && order.status !== "delivered" && (
                <SmallButton tone="danger" disabled={busy} onClick={() => setConfirm(true)}><Ban className="h-4 w-4" /> Cancel this order</SmallButton>
              )}
            </div>
            <p className="mt-5 text-xs leading-relaxed text-ink-soft">Cancelling puts the items back in stock. Customers see every change on their tracking page.</p>
          </Card>
          <Card title="Timeline"><OrderTimeline order={order} /></Card>
        </div>
      </div>

      <Dialog open={confirm} onClose={() => setConfirm(false)} title={`Cancel ${order.number}?`}>
        <p className="text-[0.95rem] leading-relaxed text-ink-soft">The items go back on the shelf and the customer will see the order as cancelled.</p>
        <div className="mt-6 flex gap-3">
          <SmallButton tone="danger" onClick={() => { setConfirm(false); run(() => orderService.setStatus(order.id, "cancelled", "Cancelled by the shop")); }}>Yes, cancel it</SmallButton>
          <SmallButton onClick={() => setConfirm(false)}>Keep it</SmallButton>
        </div>
      </Dialog>
    </AdminPage>
  );
}
