"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { Search } from "lucide-react";
import { formatDate, formatPKR } from "@/lib/format";
import { statusLabel } from "@/lib/commerce/orders";
import { customersFrom, type CustomerRow } from "@/lib/admin/stats";
import { useAccountStore } from "@/store/useAccountStore";
import { useBackendLive } from "@/components/backend/BackendProvider";
import { useAdminOrders } from "@/lib/commerce/useOrders";
import { adminApi, type AccountRow } from "@/lib/admin/liveApi";
import { LiveSubscribers } from "./live/LiveSubscribers";
import { AdminPage, Card, Dialog, Pager, Pill, SmallButton, rowCls, smallInput, tableWrap, td, th } from "./ui";
import { statusTone } from "./tones";

const PER = 12;

export function AdminCustomers() {
  const feed = useAdminOrders();
  const orders = feed.orders;
  const live = useBackendLive();
  const demoProfiles = useAccountStore((s) => s.profiles);
  // with Firebase on, the accounts come from the database; in the demo, from this browser
  const [accounts, setAccounts] = useState<AccountRow[]>([]);
  useEffect(() => {
    if (live) void adminApi.customers().then((res) => res.ok && setAccounts(res.data.customers));
  }, [live]);
  const profiles = useMemo(() => (live ? accounts : Object.values(demoProfiles)), [live, accounts, demoProfiles]);
  const [q, setQ] = useState("");
  const [page, setPage] = useState(1);
  const [open, setOpen] = useState<CustomerRow | null>(null);

  const rows = useMemo(() => customersFrom(orders, profiles), [orders, profiles]);
  const filtered = useMemo(() => {
    const n = q.trim().toLowerCase();
    return n ? rows.filter((r) => [r.name, r.email, r.phone, r.city].some((v) => v.toLowerCase().includes(n))) : rows;
  }, [rows, q]);
  const pages = Math.max(1, Math.ceil(filtered.length / PER));
  const current = Math.min(page, pages);
  const shown = filtered.slice((current - 1) * PER, current * PER);
  const theirOrders = open ? orders.filter((o) => o.customer.email.toLowerCase() === open.email.toLowerCase()).sort((a, b) => b.createdAt.localeCompare(a.createdAt)) : [];

  return (
    <AdminPage title="Customers" intro={live ? `${rows.length} customers: everyone with an account or an order.` : `${rows.length} customers, built from the orders and accounts in this demo.`}>
      <Card flush>
        <div className="p-5">
          <label className="relative block max-w-md">
            <span className="sr-only">Search customers</span>
            <Search className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-soft" />
            <input value={q} onChange={(e) => { setQ(e.target.value); setPage(1); }} placeholder="Search by name, email, phone or city" className={`${smallInput} w-full pl-11`} />
          </label>
        </div>
        <div className={tableWrap}>
          <table className="w-full min-w-[48rem]">
            <caption className="sr-only">Customers</caption>
            <thead><tr><th className={th}>Customer</th><th className={th}>Phone</th><th className={th}>City</th><th className={`${th} text-right`}>Orders</th><th className={`${th} text-right`}>Spent</th><th className={th}>Last order</th></tr></thead>
            <tbody>
              {shown.map((c) => (
                <tr key={c.email} className={`${rowCls} cursor-pointer`} onClick={() => setOpen(c)}>
                  <td className={td}>
                    <button type="button" onClick={() => setOpen(c)} className="text-left font-bold underline-offset-4 hover:underline">{c.name}</button>
                    {c.hasAccount && <span className="ml-2 align-middle"><Pill tone="info">Account</Pill></span>}
                    <span className="block text-xs text-ink-soft">{c.email}</span>
                  </td>
                  <td className={td}>{c.phone}</td>
                  <td className={td}>{c.city || "—"}</td>
                  <td className={`${td} text-right tabular-nums`}>{c.orders}</td>
                  <td className={`${td} text-right font-bold tabular-nums`}>{formatPKR(c.spent)}</td>
                  <td className={td}>{formatDate(c.last)}</td>
                </tr>
              ))}
              {shown.length === 0 && <tr><td colSpan={6} className="px-4 py-12 text-center text-ink-soft">No customers match that search.</td></tr>}
            </tbody>
          </table>
        </div>
        <Pager page={current} pages={pages} onPage={setPage} />
      </Card>

      <Dialog open={!!open} onClose={() => setOpen(null)} title={open?.name ?? ""} wide>
        {open && (
          <div>
            <p className="text-sm text-ink-soft">{open.email} · {open.phone}{open.city ? ` · ${open.city}` : ""}</p>
            <p className="mt-3 text-[0.95rem]"><strong>{open.orders}</strong> orders · <strong>{formatPKR(open.spent)}</strong> spent</p>
            {theirOrders.length === 0 ? <p className="mt-6 text-sm text-ink-soft">No orders yet. This customer only has an account.</p> : (
              <ul className="mt-6 divide-y divide-ink/10">
                {theirOrders.map((o) => (
                  <li key={o.id} className="flex flex-wrap items-center justify-between gap-3 py-3">
                    <span><Link href={`/admin/orders/${o.id}`} className="font-bold underline-offset-4 hover:underline">{o.number}</Link><span className="ml-3 text-sm text-ink-soft">{formatDate(o.createdAt)}</span></span>
                    <span className="flex items-center gap-3"><Pill tone={statusTone(o.status)}>{statusLabel(o.status)}</Pill><span className="font-bold tabular-nums">{formatPKR(o.total)}</span></span>
                  </li>
                ))}
              </ul>
            )}
            <div className="mt-6"><SmallButton onClick={() => setOpen(null)}>Close</SmallButton></div>
          </div>
        )}
      </Dialog>
      {live && <LiveSubscribers />}
    </AdminPage>
  );
}
