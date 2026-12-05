"use client";

import { useCallback, useState } from "react";
import { Search } from "lucide-react";
import { useCatalog } from "@/components/backend/CatalogProvider";
import { docToSummary, type ProductDoc } from "@/data/catalog/doc";
import { adminApi, useAdminResource } from "@/lib/admin/liveApi";
import { Notice } from "@/components/ui/Form";
import { ProductThumb } from "@/components/product/ProductThumb";
import { AdminPage, Card, Pager, Pill, SmallButton, StatTile, rowCls, smallInput, tableWrap, td, th } from "../ui";
import { LoadGate } from "./LoadGate";

const PER = 12;
const LOW_STOCK = 5;

function StockInput({ product, onSet, busy }: { product: ProductDoc; onSet: (id: string, stock: number) => void; busy: boolean }) {
  const value = product.stock ?? 0;
  const [draft, setDraft] = useState<string | null>(null);
  const commit = () => {
    if (draft !== null && /^\d+$/.test(draft.trim()) && Number(draft) !== value) onSet(product.id, Number(draft));
    setDraft(null);
  };
  return (
    <div className="flex items-center gap-1.5">
      <SmallButton className="!h-9 !w-9 !px-0" aria-label={`One less ${product.name}`} onClick={() => onSet(product.id, value - 1)} disabled={busy || value <= 0}>−</SmallButton>
      <input
        type="number" min={0} inputMode="numeric" aria-label={`Units of ${product.name} in stock`} value={draft ?? value} disabled={busy}
        onChange={(e) => setDraft(e.target.value)} onBlur={commit}
        onKeyDown={(e) => { if (e.key === "Enter") (e.target as HTMLInputElement).blur(); if (e.key === "Escape") setDraft(null); }}
        className="h-9 w-20 rounded-full bg-paper px-3 text-center text-sm font-bold tabular-nums outline-none ring-1 ring-ink/15 focus:ring-2 focus:ring-clay disabled:opacity-60"
      />
      <SmallButton className="!h-9 !w-9 !px-0" aria-label={`One more ${product.name}`} onClick={() => onSet(product.id, value + 1)} disabled={busy}>+</SmallButton>
    </div>
  );
}

/** Stock levels once Firebase is on: every change is saved to Firestore straight away. */
export function LiveInventory() {
  const { categoryById } = useCatalog();
  const load = useCallback(() => adminApi.list(), []);
  const { state, reload, mutate } = useAdminResource(load);
  const [q, setQ] = useState("");
  const [view, setView] = useState<"all" | "low" | "out">("all");
  const [page, setPage] = useState(1);
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState("");

  const setStock = async (id: string, stock: number) => {
    setBusy(id);
    setError("");
    const res = await adminApi.patch(id, { stock: Math.max(0, stock) });
    setBusy(null);
    if (res.ok) mutate((d) => ({ ...d, products: d.products.map((p) => (p.id === id ? res.data.product : p)) }));
    else setError(res.error);
  };

  const restock = async (list: ProductDoc[]) => {
    setBusy("all");
    setError("");
    for (const p of list) {
      const res = await adminApi.patch(p.id, { stock: 20 });
      if (!res.ok) {
        setError(res.error);
        break;
      }
      mutate((d) => ({ ...d, products: d.products.map((x) => (x.id === p.id ? res.data.product : x)) }));
    }
    setBusy(null);
  };

  return (
    <LoadGate state={state} reload={reload}>
      {({ products, imported }) => {
        const stockOf = (p: ProductDoc) => p.stock ?? 0;
        const low = products.filter((p) => stockOf(p) > 0 && stockOf(p) <= LOW_STOCK);
        const out = products.filter((p) => stockOf(p) <= 0);
        const units = products.reduce((n, p) => n + stockOf(p), 0);
        const needle = q.trim().toLowerCase();
        const filtered = products
          .filter((p) => (view === "all" ? true : view === "low" ? stockOf(p) > 0 && stockOf(p) <= LOW_STOCK : stockOf(p) <= 0))
          .filter((p) => !needle || `${p.name} ${p.sku}`.toLowerCase().includes(needle))
          .sort((a, b) => stockOf(a) - stockOf(b) || a.name.localeCompare(b.name));
        const pages = Math.max(1, Math.ceil(filtered.length / PER));
        const current = Math.min(page, pages);
        const rows = filtered.slice((current - 1) * PER, current * PER);
        return (
          <AdminPage
            title="Inventory"
            intro="Stock levels for every product. Orders take stock off the shelf and cancelled orders put it back. Changes are saved as you make them."
            actions={low.length + out.length > 0 ? <SmallButton tone="dark" disabled={busy !== null} onClick={() => restock([...low, ...out])}>Restock {low.length + out.length} to 20</SmallButton> : undefined}
          >
            {!imported && <Notice tone="info" className="mb-6">There are no products in your database yet. Import the starter toys from the Products page first.</Notice>}
            {error && <Notice tone="error" className="mb-6">{error}</Notice>}
            <ul className="mb-6 grid grid-cols-2 gap-4 lg:grid-cols-4">
              <li><StatTile label="Products" value={products.length} /></li>
              <li><StatTile label="Units on the shelf" value={units.toLocaleString("en-PK")} /></li>
              <li><StatTile label="Low stock" value={low.length} hint={`${LOW_STOCK} or fewer`} tone={low.length ? "warn" : undefined} /></li>
              <li><StatTile label="Sold out" value={out.length} tone={out.length ? "warn" : undefined} /></li>
            </ul>
            <Card flush>
              <div className="flex flex-wrap items-center gap-3 p-5">
                <label className="relative min-w-[14rem] flex-1">
                  <span className="sr-only">Search products</span>
                  <Search className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-soft" />
                  <input value={q} onChange={(e) => { setQ(e.target.value); setPage(1); }} placeholder="Search products" className={`${smallInput} w-full pl-11`} />
                </label>
                <div role="group" aria-label="Show" className="flex gap-2">
                  {([["all", "All"], ["low", "Low stock"], ["out", "Sold out"]] as const).map(([id, label]) => (
                    <SmallButton key={id} aria-pressed={view === id} onClick={() => { setView(id); setPage(1); }} className={view === id ? "!bg-ink !text-bone" : ""}>{label}</SmallButton>
                  ))}
                </div>
              </div>
              <div className={tableWrap}>
                <table className="w-full min-w-[40rem]">
                  <caption className="sr-only">Stock levels</caption>
                  <thead><tr><th className={th}>Product</th><th className={th}>Category</th><th className={th}>Status</th><th className={th}>Units</th></tr></thead>
                  <tbody>
                    {rows.map((p) => (
                      <tr key={p.id} className={rowCls}>
                        <td className={td}><div className="flex items-center gap-3.5"><span className="block w-11 shrink-0 overflow-hidden rounded-xl"><ProductThumb product={docToSummary(p)} sizes="44px" /></span><span className="max-w-[18rem] truncate font-bold">{p.name}</span></div></td>
                        <td className={td}>{categoryById(p.cats[0])?.name}</td>
                        <td className={td}><Pill tone={stockOf(p) <= 0 ? "bad" : stockOf(p) <= LOW_STOCK ? "warn" : "good"}>{stockOf(p) <= 0 ? "Sold out" : stockOf(p) <= LOW_STOCK ? "Low" : "OK"}</Pill></td>
                        <td className={td}><StockInput product={p} onSet={setStock} busy={busy === p.id || busy === "all"} /></td>
                      </tr>
                    ))}
                    {rows.length === 0 && <tr><td colSpan={4} className="px-4 py-12 text-center text-ink-soft">Nothing to show here.</td></tr>}
                  </tbody>
                </table>
              </div>
              <Pager page={current} pages={pages} onPage={setPage} />
            </Card>
          </AdminPage>
        );
      }}
    </LoadGate>
  );
}
