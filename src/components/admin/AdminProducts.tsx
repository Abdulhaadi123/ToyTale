"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { Eye, EyeOff, Pencil, Plus, Search, Trash2 } from "lucide-react";
import { useCatalog } from "@/components/backend/CatalogProvider";
import { formatPKR } from "@/lib/format";
import { LOW_STOCK, useAdminCatalog, type AdminProduct } from "@/lib/admin/catalog";
import { useAdminStore } from "@/store/useAdminStore";
import { ProductThumb } from "@/components/product/ProductThumb";
import { AdminPage, Card, Dialog, Pager, Pill, SmallButton, rowCls, smallInput, tableWrap, td, th } from "./ui";
import { ProductDialog } from "./ProductDialog";
import { useBackendLive } from "@/components/backend/BackendProvider";
import { LiveProducts } from "./live/LiveProducts";

const PER = 10;
type StatusFilter = "all" | "active" | "hidden" | "local" | "low" | "out";

function DemoProducts() {
  const { categories, categoryById } = useCatalog();
  const products = useAdminCatalog();
  const editProduct = useAdminStore((s) => s.editProduct);
  const removeCreated = useAdminStore((s) => s.removeCreated);
  const [q, setQ] = useState("");
  const [cat, setCat] = useState("all");
  const [status, setStatus] = useState<StatusFilter>("all");
  const [page, setPage] = useState(1);
  const [editing, setEditing] = useState<AdminProduct | null | "new">(null);
  const [deleting, setDeleting] = useState<AdminProduct | null>(null);

  const filtered = useMemo(() => {
    const needle = q.trim().toLowerCase();
    return products.filter((p) => {
      if (needle && !`${p.name} ${p.tagline}`.toLowerCase().includes(needle)) return false;
      if (cat !== "all" && !p.categories.includes(cat as never)) return false;
      if (status === "active") return !p.hidden;
      if (status === "hidden") return p.hidden;
      if (status === "local") return p.local;
      if (status === "low") return p.stock > 0 && p.stock <= LOW_STOCK;
      if (status === "out") return p.stock <= 0;
      return true;
    });
  }, [products, q, cat, status]);
  const pages = Math.max(1, Math.ceil(filtered.length / PER));
  const current = Math.min(page, pages);
  const rows = filtered.slice((current - 1) * PER, current * PER);
  const reset = () => setPage(1);

  return (
    <AdminPage
      title="Products"
      intro={`${products.length} products. Add toys, change prices and sale prices, adjust stock or hide a product from the store.`}
      actions={<button type="button" onClick={() => setEditing("new")} className="inline-flex h-11 items-center gap-2 rounded-full bg-ink px-6 font-display text-sm font-bold text-bone transition-transform hover:scale-105"><Plus className="h-4 w-4" /> Add product</button>}
    >
      <Card flush>
        <div className="flex flex-wrap items-center gap-3 p-5">
          <label className="relative min-w-[14rem] flex-1">
            <span className="sr-only">Search products</span>
            <Search className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-soft" />
            <input value={q} onChange={(e) => { setQ(e.target.value); reset(); }} placeholder="Search products" className={`${smallInput} w-full pl-11`} />
          </label>
          <label><span className="sr-only">Category</span>
            <select value={cat} onChange={(e) => { setCat(e.target.value); reset(); }} className={smallInput}>
              <option value="all">All categories</option>
              {categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
            </select>
          </label>
          <label><span className="sr-only">Status</span>
            <select value={status} onChange={(e) => { setStatus(e.target.value as StatusFilter); reset(); }} className={smallInput}>
              <option value="all">All products</option>
              <option value="active">Visible in store</option>
              <option value="hidden">Hidden</option>
              <option value="local">Added in admin</option>
              <option value="low">Low stock</option>
              <option value="out">Sold out</option>
            </select>
          </label>
        </div>
        <div className={tableWrap}>
          <table className="w-full min-w-[52rem]">
            <caption className="sr-only">Products</caption>
            <thead><tr><th className={th}>Product</th><th className={th}>Category</th><th className={th}>Price</th><th className={th}>Stock</th><th className={th}>Status</th><th className={th}><span className="sr-only">Actions</span></th></tr></thead>
            <tbody>
              {rows.map((p) => (
                <tr key={p.id} className={rowCls}>
                  <td className={td}>
                    <div className="flex items-center gap-3.5">
                      <span className="block w-12 shrink-0 overflow-hidden rounded-xl"><ProductThumb product={p} sizes="48px" /></span>
                      <div className="min-w-0">
                        <Link href={`/product/${p.slug}`} className="block max-w-[18rem] truncate font-bold underline-offset-4 hover:underline">{p.name}</Link>
                        <span className="block max-w-[18rem] truncate text-xs text-ink-soft">{p.tagline}</span>
                      </div>
                    </div>
                  </td>
                  <td className={td}>{categoryById(p.categories[0])?.name}</td>
                  <td className={`${td} tabular-nums`}>{p.salePrice ? <><span className="font-bold text-clay-deep">{formatPKR(p.salePrice)}</span><s className="block text-xs text-ink-soft">{formatPKR(p.price)}</s></> : <span className="font-bold">{formatPKR(p.price)}</span>}</td>
                  <td className={td}><Pill tone={p.stock <= 0 ? "bad" : p.stock <= LOW_STOCK ? "warn" : "good"}>{p.stock <= 0 ? "Sold out" : `${p.stock} in stock`}</Pill></td>
                  <td className={td}>
                    <div className="flex flex-wrap gap-1.5">
                      <Pill tone={p.hidden ? "neutral" : "good"}>{p.hidden ? "Hidden" : "Visible"}</Pill>
                      {p.local && <Pill tone="info">Added here</Pill>}
                    </div>
                  </td>
                  <td className={`${td} text-right`}>
                    <div className="flex justify-end gap-1.5">
                      <SmallButton onClick={() => setEditing(p)} aria-label={`Edit ${p.name}`}><Pencil className="h-4 w-4" /> Edit</SmallButton>
                      <SmallButton onClick={() => editProduct(p.id, { hidden: !p.hidden })} aria-label={p.hidden ? `Show ${p.name} in the store` : `Hide ${p.name} from the store`} title={p.hidden ? "Show in store" : "Hide from store"}>{p.hidden ? <Eye className="h-4 w-4" /> : <EyeOff className="h-4 w-4" />}</SmallButton>
                      {p.local && <SmallButton tone="danger" onClick={() => setDeleting(p)} aria-label={`Delete ${p.name}`}><Trash2 className="h-4 w-4" /></SmallButton>}
                    </div>
                  </td>
                </tr>
              ))}
              {rows.length === 0 && <tr><td colSpan={6} className="px-4 py-12 text-center text-ink-soft">No products match these filters.</td></tr>}
            </tbody>
          </table>
        </div>
        <Pager page={current} pages={pages} onPage={setPage} />
      </Card>

      <ProductDialog open={editing !== null} onClose={() => setEditing(null)} product={editing === "new" || editing === null ? undefined : editing} />
      <Dialog open={!!deleting} onClose={() => setDeleting(null)} title={`Delete ${deleting?.name ?? ""}?`}>
        <p className="text-[0.95rem] leading-relaxed text-ink-soft">This removes the product you added. Past orders keep their line items.</p>
        <div className="mt-6 flex gap-3">
          <SmallButton tone="danger" onClick={() => { if (deleting) removeCreated(deleting.id); setDeleting(null); }}>Delete product</SmallButton>
          <SmallButton onClick={() => setDeleting(null)}>Keep it</SmallButton>
        </div>
      </Dialog>
    </AdminPage>
  );
}

/** With Firebase on, the real catalogue in Firestore; otherwise the browser-only demo. */
export function AdminProducts() {
  return useBackendLive() ? <LiveProducts /> : <DemoProducts />;
}
