"use client";

import Link from "next/link";
import { useCallback, useMemo, useState } from "react";
import { Eye, EyeOff, Lock, Pencil, Plus, Search, Trash2 } from "lucide-react";
import { useCatalog } from "@/components/backend/CatalogProvider";
import { docToSummary, type ProductDoc } from "@/data/catalog/doc";
import { toyById } from "@/data/toys";
import { adminApi, useAdminResource, type ImportResult } from "@/lib/admin/liveApi";
import { formatPKR } from "@/lib/format";
import { Notice } from "@/components/ui/Form";
import { ProductThumb } from "@/components/product/ProductThumb";
import { AdminPage, Card, Dialog, Pager, Pill, SmallButton, rowCls, smallInput, tableWrap, td, th } from "../ui";
import { ImportCard } from "./ImportCard";
import { LiveProductDialog } from "./LiveProductDialog";
import { LoadGate } from "./LoadGate";

const PER = 12;
const LOW_STOCK = 5;
type StatusFilter = "all" | "visible" | "hidden" | "low" | "out";

/** The products screen once Firebase is on: the real catalogue in Firestore, edited through the server. */
export function LiveProducts() {
  const load = useCallback(() => adminApi.list(), []);
  const { state, reload, mutate } = useAdminResource(load);
  const [q, setQ] = useState("");
  const [cat, setCat] = useState("all");
  const [status, setStatus] = useState<StatusFilter>("all");
  const [page, setPage] = useState(1);
  const [editing, setEditing] = useState<ProductDoc | "new" | null>(null);
  const [deleting, setDeleting] = useState<ProductDoc | null>(null);
  const [busy, setBusy] = useState<string | null>(null);
  const [message, setMessage] = useState<{ tone: "success" | "error"; text: string } | null>(null);

  const replace = (product: ProductDoc) => mutate((d) => ({ ...d, products: d.products.some((p) => p.id === product.id) ? d.products.map((p) => (p.id === product.id ? product : p)) : [product, ...d.products] }));

  const toggle = async (p: ProductDoc) => {
    setBusy(p.id);
    const res = await adminApi.patch(p.id, { published: !p.published });
    setBusy(null);
    if (res.ok) {
      replace(res.data.product);
      setMessage({ tone: "success", text: `${p.name} is now ${res.data.product.published ? "visible in" : "hidden from"} the shop.` });
    } else setMessage({ tone: "error", text: res.error });
  };

  const confirmDelete = async () => {
    const p = deleting;
    if (!p) return;
    setBusy(p.id);
    const res = await adminApi.remove(p.id);
    setBusy(null);
    setDeleting(null);
    if (res.ok) {
      mutate((d) => ({ ...d, products: d.products.filter((x) => x.id !== p.id) }));
      setMessage({ tone: "success", text: `${p.name} was deleted. Past orders keep their line items.` });
    } else setMessage({ tone: "error", text: res.error });
  };

  return (
    <LoadGate state={state} reload={reload}>
      {({ products, imported, storage }) => (
        <Body
          products={products}
          imported={imported}
          q={q} setQ={setQ} cat={cat} setCat={setCat} status={status} setStatus={setStatus} page={page} setPage={setPage}
          busy={busy} message={message} dismiss={() => setMessage(null)}
          onEdit={setEditing} onDelete={setDeleting} onToggle={toggle}
          onImported={(r) => { void reload(); setMessage({ tone: "success", text: `Done. ${r.products.created} toys added, ${r.products.skipped} already there${r.products.replaced ? `, ${r.products.replaced} reset` : ""}. ${r.coupons.created ? `${r.coupons.created} coupons added. ` : ""}${r.settingsCreated ? "Store settings saved." : ""}` }); }}
          dialog={
            <>
              {editing !== null && (
                <LiveProductDialog
                  key={editing === "new" ? "new" : editing.id}
                  product={editing === "new" ? undefined : editing}
                  storage={storage}
                  onClose={() => setEditing(null)}
                  onSaved={(product, created) => {
                    replace(product);
                    setEditing(null);
                    setMessage({ tone: "success", text: created ? `${product.name} was added to the shop.` : `${product.name} was saved.` });
                  }}
                />
              )}
              <Dialog open={!!deleting} onClose={() => setDeleting(null)} title={`Delete ${deleting?.name ?? ""}?`}>
                <p className="text-[0.95rem] leading-relaxed text-ink-soft">This removes the product from the shop for good. Past orders keep their line items. To only take it off sale for a while, hide it instead.</p>
                <div className="mt-6 flex flex-wrap gap-3">
                  <SmallButton tone="danger" onClick={confirmDelete} disabled={busy !== null}>Delete product</SmallButton>
                  <SmallButton onClick={() => setDeleting(null)}>Keep it</SmallButton>
                </div>
              </Dialog>
            </>
          }
        />
      )}
    </LoadGate>
  );
}

interface BodyProps {
  products: ProductDoc[];
  imported: boolean;
  q: string; setQ: (v: string) => void;
  cat: string; setCat: (v: string) => void;
  status: StatusFilter; setStatus: (v: StatusFilter) => void;
  page: number; setPage: (n: number) => void;
  busy: string | null;
  message: { tone: "success" | "error"; text: string } | null;
  dismiss: () => void;
  onEdit: (p: ProductDoc | "new") => void;
  onDelete: (p: ProductDoc) => void;
  onToggle: (p: ProductDoc) => void;
  onImported: (r: ImportResult) => void;
  dialog: React.ReactNode;
}

function Body({ products, imported, q, setQ, cat, setCat, status, setStatus, page, setPage, busy, message, dismiss, onEdit, onDelete, onToggle, onImported, dialog }: BodyProps) {
  const { categories, categoryById } = useCatalog();
  const filtered = useMemo(() => {
    const needle = q.trim().toLowerCase();
    return products.filter((p) => {
      if (needle && !`${p.name} ${p.tag} ${p.sku}`.toLowerCase().includes(needle)) return false;
      if (cat !== "all" && !p.cats.includes(cat as never)) return false;
      if (status === "visible") return p.published;
      if (status === "hidden") return !p.published;
      if (status === "low") return (p.stock ?? 0) > 0 && (p.stock ?? 0) <= LOW_STOCK;
      if (status === "out") return (p.stock ?? 0) <= 0;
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
      intro={imported ? `${products.length} products. Add toys, change prices and pictures, adjust stock, or hide a product from the shop. Changes go live straight away.` : "Your shop is showing the starter toys that come with the site. Import them below to start managing them here."}
      actions={
        <button type="button" onClick={() => onEdit("new")} className="inline-flex h-11 items-center gap-2 rounded-full bg-ink px-6 font-display text-sm font-bold text-bone transition-transform hover:scale-105">
          <Plus className="h-4 w-4" /> Add product
        </button>
      }
    >
      {message && (
        <Notice tone={message.tone === "success" ? "success" : "error"} className="mb-5">
          <span className="flex items-start justify-between gap-4">
            <span>{message.text}</span>
            <button type="button" onClick={dismiss} className="shrink-0 text-sm font-bold underline underline-offset-4">Dismiss</button>
          </span>
        </Notice>
      )}
      {!imported && <div className="mb-8"><ImportCard imported={false} onDone={onImported} /></div>}
      {products.length > 0 && (
        <Card flush>
          <div className="flex flex-wrap items-center gap-3 p-5">
            <label className="relative min-w-[14rem] flex-1">
              <span className="sr-only">Search products</span>
              <Search className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-soft" />
              <input value={q} onChange={(e) => { setQ(e.target.value); reset(); }} placeholder="Search by name or code" className={`${smallInput} w-full pl-11`} />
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
                <option value="visible">Visible in shop</option>
                <option value="hidden">Hidden</option>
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
                {rows.map((p) => {
                  const summary = docToSummary(p);
                  const locked = !!toyById(p.id);
                  const stock = p.stock ?? 0;
                  return (
                    <tr key={p.id} className={rowCls}>
                      <td className={td}>
                        <div className="flex items-center gap-3.5">
                          <span className="block w-12 shrink-0 overflow-hidden rounded-xl"><ProductThumb product={summary} sizes="48px" /></span>
                          <div className="min-w-0">
                            <Link href={`/product/${p.slug}`} className="block max-w-[18rem] truncate font-bold underline-offset-4 hover:underline">{p.name}</Link>
                            <span className="block max-w-[18rem] truncate text-xs text-ink-soft">{p.sku} · {p.tag}</span>
                          </div>
                        </div>
                      </td>
                      <td className={td}>{categoryById(p.cats[0])?.name}</td>
                      <td className={`${td} tabular-nums`}>{p.sale ? <><span className="font-bold text-clay-deep">{formatPKR(p.sale)}</span><s className="block text-xs text-ink-soft">{formatPKR(p.price)}</s></> : <span className="font-bold">{formatPKR(p.price)}</span>}</td>
                      <td className={td}><Pill tone={stock <= 0 ? "bad" : stock <= LOW_STOCK ? "warn" : "good"}>{stock <= 0 ? "Sold out" : `${stock} in stock`}</Pill></td>
                      <td className={td}>
                        <div className="flex flex-wrap gap-1.5">
                          <Pill tone={p.published ? "good" : "neutral"}>{p.published ? "Visible" : "Hidden"}</Pill>
                          {locked && <Pill tone="info"><Lock className="mr-1 h-3 w-3" /> Story toy</Pill>}
                        </div>
                      </td>
                      <td className={`${td} text-right`}>
                        <div className="flex justify-end gap-1.5">
                          <SmallButton onClick={() => onEdit(p)} aria-label={`Edit ${p.name}`}><Pencil className="h-4 w-4" /> Edit</SmallButton>
                          <SmallButton
                            onClick={() => onToggle(p)}
                            disabled={busy === p.id || (locked && p.published)}
                            aria-label={p.published ? `Hide ${p.name} from the shop` : `Show ${p.name} in the shop`}
                            title={locked && p.published ? "This toy is part of the ToyTale story pages, so it can't be hidden" : p.published ? "Hide from shop" : "Show in shop"}
                          >
                            {p.published ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                          </SmallButton>
                          <SmallButton
                            tone="danger"
                            onClick={() => onDelete(p)}
                            disabled={busy === p.id || locked}
                            aria-label={`Delete ${p.name}`}
                            title={locked ? "This toy is part of the ToyTale story pages, so it can't be deleted" : "Delete"}
                          >
                            <Trash2 className="h-4 w-4" />
                          </SmallButton>
                        </div>
                      </td>
                    </tr>
                  );
                })}
                {rows.length === 0 && <tr><td colSpan={6} className="px-4 py-12 text-center text-ink-soft">No products match these filters.</td></tr>}
              </tbody>
            </table>
          </div>
          <Pager page={current} pages={pages} onPage={setPage} />
        </Card>
      )}
      {imported && <div className="mt-8"><ImportCard imported onDone={onImported} /></div>}
      {dialog}
    </AdminPage>
  );
}
