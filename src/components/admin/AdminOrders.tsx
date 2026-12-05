"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { Search } from "lucide-react";
import { formatDate, formatPKR } from "@/lib/format";
import { ORDER_STATUSES, PAYMENT_STATUSES, paymentLabel, paymentMethodLabel, statusLabel, type OrderStatus, type PaymentStatus } from "@/lib/commerce/orders";
import { orderService } from "@/lib/services";
import { useAdminOrders } from "@/lib/commerce/useOrders";
import { Notice } from "@/components/ui/Form";
import { AdminPage, Card, Pager, Pill, SmallButton, rowCls, smallInput, tableWrap, td, th } from "./ui";
import { payTone, statusTone } from "./tones";

const PER = 12;

export function AdminOrders() {
  const feed = useAdminOrders();
  const orders = feed.orders;
  const [problem, setProblem] = useState("");
  const [q, setQ] = useState("");
  const [status, setStatus] = useState<"all" | OrderStatus>("all");
  const [pay, setPay] = useState<"all" | PaymentStatus>("all");
  const [page, setPage] = useState(1);

  const filtered = useMemo(() => {
    const needle = q.trim().toLowerCase();
    return [...orders]
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
      .filter((o) => (status === "all" || o.status === status) && (pay === "all" || o.paymentStatus === pay))
      .filter((o) => !needle || [o.number, o.customer.name, o.customer.email, o.customer.phone, o.shipping.city].some((v) => v.toLowerCase().includes(needle)));
  }, [orders, q, status, pay]);
  const pages = Math.max(1, Math.ceil(filtered.length / PER));
  const current = Math.min(page, pages);
  const rows = filtered.slice((current - 1) * PER, current * PER);

  const advance = async (id: string, next: OrderStatus) => {
    setProblem("");
    try {
      await orderService.setStatus(id, next);
    } catch (e) {
      setProblem(e instanceof Error ? e.message : "That didn't work. Please try again.");
    }
  };

  const nextOf = (s: OrderStatus): OrderStatus | null => {
    const i = ORDER_STATUSES.findIndex((x) => x.id === s);
    return i >= 0 && i < ORDER_STATUSES.length - 1 ? ORDER_STATUSES[i + 1].id : null;
  };

  return (
    <AdminPage title="Orders" intro={`${orders.length >= 500 ? "The newest 500 orders" : `${orders.length} orders`}. Open an order to change its status, mark a payment as received or cancel it.`}>
      {feed.error && (
        <Notice tone="error" className="mb-5">
          {feed.error} <button type="button" onClick={feed.reload} className="font-bold underline underline-offset-4">Try again</button>
        </Notice>
      )}
      {problem && <Notice tone="error" className="mb-5">{problem}</Notice>}
      {!feed.ready && !feed.error ? (
        <div className="h-[24rem] animate-pulse rounded-[2rem] bg-ink/6" role="status" aria-label="Loading orders" />
      ) : (
      <Card flush>
        <div className="flex flex-wrap items-center gap-3 p-5">
          <label className="relative min-w-[14rem] flex-1">
            <span className="sr-only">Search orders</span>
            <Search className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-soft" />
            <input value={q} onChange={(e) => { setQ(e.target.value); setPage(1); }} placeholder="Search by order number, name, email, phone or city" className={`${smallInput} w-full pl-11`} />
          </label>
          <label>
            <span className="sr-only">Order status</span>
            <select value={status} onChange={(e) => { setStatus(e.target.value as typeof status); setPage(1); }} className={smallInput}>
              <option value="all">All statuses</option>
              {ORDER_STATUSES.map((s) => <option key={s.id} value={s.id}>{s.label}</option>)}
              <option value="cancelled">Cancelled</option>
            </select>
          </label>
          <label>
            <span className="sr-only">Payment status</span>
            <select value={pay} onChange={(e) => { setPay(e.target.value as typeof pay); setPage(1); }} className={smallInput}>
              <option value="all">All payments</option>
              {PAYMENT_STATUSES.map((s) => <option key={s.id} value={s.id}>{s.label}</option>)}
            </select>
          </label>
        </div>
        <div className={tableWrap}>
          <table className="w-full min-w-[56rem]">
            <caption className="sr-only">Orders</caption>
            <thead><tr><th className={th}>Order</th><th className={th}>Customer</th><th className={th}>Items</th><th className={th}>Payment</th><th className={th}>Status</th><th className={`${th} text-right`}>Total</th><th className={th}><span className="sr-only">Actions</span></th></tr></thead>
            <tbody>
              {rows.map((o) => {
                const next = nextOf(o.status);
                const n = o.items.reduce((a, i) => a + i.quantity, 0);
                return (
                  <tr key={o.id} className={rowCls}>
                    <td className={td}><Link href={`/admin/orders/${o.id}`} className="font-bold underline-offset-4 hover:underline">{o.number}</Link><span className="block text-xs text-ink-soft">{formatDate(o.createdAt)}{o.source === "storefront" && " · from the store"}</span></td>
                    <td className={td}>{o.customer.name}<span className="block text-xs text-ink-soft">{o.shipping.city}</span></td>
                    <td className={`${td} tabular-nums`}>{n}</td>
                    <td className={td}><Pill tone={payTone(o.paymentStatus)}>{paymentLabel(o.paymentStatus)}</Pill><span className="mt-1 block text-xs text-ink-soft">{paymentMethodLabel(o.paymentMethod)}</span></td>
                    <td className={td}><Pill tone={statusTone(o.status)}>{statusLabel(o.status)}</Pill></td>
                    <td className={`${td} text-right font-bold tabular-nums`}>{formatPKR(o.total)}</td>
                    <td className={`${td} text-right`}>
                      {next ? <SmallButton onClick={() => void advance(o.id, next)}>Mark {statusLabel(next).toLowerCase()}</SmallButton> : <Link href={`/admin/orders/${o.id}`} className="text-sm font-bold underline-offset-4 hover:underline">View</Link>}
                    </td>
                  </tr>
                );
              })}
              {rows.length === 0 && <tr><td colSpan={7} className="px-4 py-12 text-center text-ink-soft">No orders match these filters.</td></tr>}
            </tbody>
          </table>
        </div>
        <Pager page={current} pages={pages} onPage={setPage} />
      </Card>
      )}
    </AdminPage>
  );
}
