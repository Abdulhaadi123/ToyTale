"use client";

import { useMemo, useState } from "react";
import { Search } from "lucide-react";
import { useCatalog } from "@/components/backend/CatalogProvider";
import { LOW_STOCK, useAdminCatalog } from "@/lib/admin/catalog";
import { useAdminStore } from "@/store/useAdminStore";
import { ProductThumb } from "@/components/product/ProductThumb";
import { AdminPage, Card, Pager, Pill, SmallButton, StatTile, rowCls, smallInput, tableWrap, td, th } from "./ui";
import { useBackendLive } from "@/components/backend/BackendProvider";
import { LiveInventory } from "./live/LiveInventory";

const PER = 12;

function StockInput({ id, name, value }: { id: string; name: string; value: number }) {
  const setStock = useAdminStore((s) => s.setStock);
  const [draft, setDraft] = useState<string | null>(null);
  const commit = () => {
    if (draft !== null && draft.trim() !== "" && Number.isFinite(Number(draft))) setStock(id, Number(draft));
    setDraft(null);
  };
  return (
    <div className="flex items-center gap-1.5">
      <SmallButton className="!h-9 !w-9 !px-0" aria-label={`One less ${name}`} onClick={() => setStock(id, value - 1)} disabled={value <= 0}>−</SmallButton>
      <input
        type="number" min={0} inputMode="numeric" aria-label={`Units of ${name} in stock`} value={draft ?? value}
        onChange={(e) => setDraft(e.target.value)} onBlur={commit} onKeyDown={(e) => { if (e.key === "Enter") (e.target as HTMLInputElement).blur(); if (e.key === "Escape") setDraft(null); }}
        className="h-9 w-20 rounded-full bg-paper px-3 text-center text-sm font-bold tabular-nums outline-none ring-1 ring-ink/15 focus:ring-2 focus:ring-clay"
      />
      <SmallButton className="!h-9 !w-9 !px-0" aria-label={`One more ${name}`} onClick={() => setStock(id, value + 1)}>+</SmallButton>
    </div>
  );
}

function DemoInventory() {
  const { categoryById } = useCatalog();
  const products = useAdminCatalog();
  const setStock = useAdminStore((s) => s.setStock);
  const [q, setQ] = useState("");
  const [view, setView] = useState<"all" | "low" | "out">("all");
  const [page, setPage] = useState(1);

  const low = products.filter((p) => p.stock > 0 && p.stock <= LOW_STOCK);
  const out = products.filter((p) => p.stock <= 0);
  const units = products.reduce((n, p) => n + p.stock, 0);

  const filtered = useMemo(() => {
    const needle = q.trim().toLowerCase();
    return products
      .filter((p) => (view === "all" ? true : view === "low" ? p.stock > 0 && p.stock <= LOW_STOCK : p.stock <= 0))
      .filter((p) => !needle || p.name.toLowerCase().includes(needle))
      .sort((a, b) => a.stock - b.stock || a.name.localeCompare(b.name));
  }, [products, q, view]);
  const pages = Math.max(1, Math.ceil(filtered.length / PER));
  const current = Math.min(page, pages);
  const rows = filtered.slice((current - 1) * PER, current * PER);

  return (
    <AdminPage
      title="Inventory"
      intro="Stock levels for every product. Orders take stock off the shelf and cancelled orders put it back."
      actions={low.length + out.length > 0 ? <SmallButton tone="dark" onClick={() => [...low, ...out].forEach((p) => setStock(p.id, 20))}>Restock {low.length + out.length} to 20</SmallButton> : undefined}
    >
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
                  <td className={td}><div className="flex items-center gap-3.5"><span className="block w-11 shrink-0 overflow-hidden rounded-xl"><ProductThumb product={p} sizes="44px" /></span><span className="max-w-[18rem] truncate font-bold">{p.name}</span></div></td>
                  <td className={td}>{categoryById(p.categories[0])?.name}</td>
                  <td className={td}><Pill tone={p.stock <= 0 ? "bad" : p.stock <= LOW_STOCK ? "warn" : "good"}>{p.stock <= 0 ? "Sold out" : p.stock <= LOW_STOCK ? "Low" : "OK"}</Pill></td>
                  <td className={td}><StockInput id={p.id} name={p.name} value={p.stock} /></td>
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
}

/** With Firebase on, stock is read from and saved to Firestore; otherwise the browser-only demo. */
export function AdminInventory() {
  return useBackendLive() ? <LiveInventory /> : <DemoInventory />;
}
